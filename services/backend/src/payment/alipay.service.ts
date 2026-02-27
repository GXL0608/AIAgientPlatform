import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

export interface AlipayOrderParams {
  outTradeNo: string;
  subject: string;
  totalAmount: string; // 单位：元，如 "0.01"
  notifyUrl: string;
}

export interface AlipayOrderResult {
  qrCode: string; // 支付宝二维码链接
}

export interface AlipayNotification {
  outTradeNo: string;
  tradeNo: string;
  tradeStatus: string;
  totalAmount: string;
}

@Injectable()
export class AlipayService {
  private appId: string;
  private privateKey: string;
  private alipayPublicKey: string;
  private gateway = 'https://openapi.alipay.com/gateway.do';

  constructor(private config: ConfigService) {
    this.appId = this.config.get('ALIPAY_APP_ID', '');
    this.privateKey = this.config.get('ALIPAY_PRIVATE_KEY', '');
    this.alipayPublicKey = this.config.get('ALIPAY_PUBLIC_KEY', '');
  }

  isConfigured(): boolean {
    return !!(this.appId && this.privateKey && this.alipayPublicKey);
  }

  /** 当面付预下单（生成二维码） */
  async createQrOrder(params: AlipayOrderParams): Promise<AlipayOrderResult> {
    const bizContent = JSON.stringify({
      out_trade_no: params.outTradeNo,
      total_amount: params.totalAmount,
      subject: params.subject,
    });

    const requestParams = this.buildParams('alipay.trade.precreate', bizContent, params.notifyUrl);
    const signedParams = this.signParams(requestParams);

    const url = `${this.gateway}?${signedParams}`;
    const res = await fetch(url);
    const data: any = await res.json();

    const response = data.alipay_trade_precreate_response;
    if (!response || response.code !== '10000') {
      throw new Error(`支付宝下单失败: ${response?.sub_msg || response?.msg || '未知错误'}`);
    }

    return { qrCode: response.qr_code };
  }

  /** 查询订单状态 */
  async queryOrder(outTradeNo: string): Promise<AlipayNotification> {
    const bizContent = JSON.stringify({ out_trade_no: outTradeNo });
    const requestParams = this.buildParams('alipay.trade.query', bizContent);
    const signedParams = this.signParams(requestParams);

    const url = `${this.gateway}?${signedParams}`;
    const res = await fetch(url);
    const data: any = await res.json();

    const response = data.alipay_trade_query_response;
    if (!response || response.code !== '10000') {
      throw new Error(`支付宝查询失败: ${response?.sub_msg || response?.msg || '未知错误'}`);
    }

    return {
      outTradeNo: response.out_trade_no,
      tradeNo: response.trade_no,
      tradeStatus: response.trade_status,
      totalAmount: response.total_amount,
    };
  }

  /** 验证支付宝异步通知签名 */
  verifyNotification(params: Record<string, string>): boolean {
    const sign = params.sign;
    const signType = params.sign_type || 'RSA2';
    if (!sign) return false;

    // 排除 sign 和 sign_type 后按 key 排序拼接
    const sorted = Object.keys(params)
      .filter(k => k !== 'sign' && k !== 'sign_type' && params[k] !== '')
      .sort()
      .map(k => `${k}=${params[k]}`)
      .join('&');

    const verify = crypto.createVerify(signType === 'RSA2' ? 'RSA-SHA256' : 'RSA-SHA1');
    verify.update(sorted, 'utf8');
    return verify.verify(this.formatPublicKey(this.alipayPublicKey), sign, 'base64');
  }

  /** 解析回调通知 */
  parseNotification(params: Record<string, string>): AlipayNotification {
    if (!this.verifyNotification(params)) {
      throw new Error('支付宝签名验证失败');
    }
    return {
      outTradeNo: params.out_trade_no,
      tradeNo: params.trade_no,
      tradeStatus: params.trade_status,
      totalAmount: params.total_amount,
    };
  }

  /** 构建公共请求参数 */
  private buildParams(method: string, bizContent: string, notifyUrl?: string): Record<string, string> {
    const params: Record<string, string> = {
      app_id: this.appId,
      method,
      charset: 'utf-8',
      sign_type: 'RSA2',
      timestamp: this.formatTimestamp(new Date()),
      version: '1.0',
      biz_content: bizContent,
    };
    if (notifyUrl) params.notify_url = notifyUrl;
    return params;
  }

  /** RSA2 签名并返回 URL 编码的查询字符串 */
  private signParams(params: Record<string, string>): string {
    // 按 key 排序拼接待签名串
    const sorted = Object.keys(params).sort().map(k => `${k}=${params[k]}`).join('&');

    const sign = crypto.createSign('RSA-SHA256');
    sign.update(sorted, 'utf8');
    const signature = sign.sign(this.formatPrivateKey(this.privateKey), 'base64');

    // URL 编码所有参数值
    const encoded = Object.keys(params)
      .sort()
      .map(k => `${k}=${encodeURIComponent(params[k])}`)
      .join('&');

    return `${encoded}&sign=${encodeURIComponent(signature)}`;
  }

  private formatTimestamp(date: Date): string {
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  }

  private formatPrivateKey(key: string): string {
    if (key.includes('-----')) return key;
    return `-----BEGIN RSA PRIVATE KEY-----\n${key.match(/.{1,64}/g)?.join('\n')}\n-----END RSA PRIVATE KEY-----`;
  }

  private formatPublicKey(key: string): string {
    if (key.includes('-----')) return key;
    return `-----BEGIN PUBLIC KEY-----\n${key.match(/.{1,64}/g)?.join('\n')}\n-----END PUBLIC KEY-----`;
  }
}
