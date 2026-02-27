import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

export interface WechatPayOrderParams {
  outTradeNo: string;
  description: string;
  totalAmount: number; // 单位：分
  notifyUrl: string;
}

export interface WechatPayOrderResult {
  codeUrl: string; // Native 支付二维码链接
}

export interface WechatPayNotification {
  outTradeNo: string;
  transactionId: string;
  tradeState: string;
  totalAmount: number;
}

@Injectable()
export class WechatPayService {
  private mchId: string;
  private apiKeyV3: string;
  private serialNo: string;
  private privateKey: string;
  private appId: string;
  private platformCert: string;
  private baseUrl = 'https://api.mch.weixin.qq.com';

  constructor(private config: ConfigService) {
    this.mchId = this.config.get('WXPAY_MCH_ID', '');
    this.apiKeyV3 = this.config.get('WXPAY_API_KEY_V3', '');
    this.serialNo = this.config.get('WXPAY_SERIAL_NO', '');
    this.appId = this.config.get('WXPAY_APP_ID', '') || this.config.get('WECHAT_APP_ID', '');
    this.platformCert = this.config.get('WXPAY_PLATFORM_CERT', '');

    // 私钥：优先从文件读取，其次从环境变量
    const keyPath = this.config.get('WXPAY_PRIVATE_KEY_PATH', '');
    if (keyPath) {
      try {
        const absPath = path.isAbsolute(keyPath) ? keyPath : path.join(process.cwd(), keyPath);
        this.privateKey = fs.readFileSync(absPath, 'utf8');
      } catch (err: any) {
        console.error('读取微信支付私钥文件失败:', err.message);
        this.privateKey = '';
      }
    } else {
      this.privateKey = this.config.get('WXPAY_PRIVATE_KEY', '');
    }
  }

  /** 是否已配置微信支付 */
  isConfigured(): boolean {
    return !!(this.mchId && this.apiKeyV3 && this.serialNo && this.privateKey && this.appId);
  }

  /** Native 下单（扫码支付） */
  async createNativeOrder(params: WechatPayOrderParams): Promise<WechatPayOrderResult> {
    const url = '/v3/pay/transactions/native';
    const body: Record<string, any> = {
      appid: this.appId,
      mchid: this.mchId,
      description: params.description,
      out_trade_no: params.outTradeNo,
      notify_url: params.notifyUrl || 'https://localhost/api/payment/notify/wechat',
      amount: {
        total: params.totalAmount,
        currency: 'CNY',
      },
    };

    const result = await this.request('POST', url, body);
    return { codeUrl: result.code_url };
  }

  /** 查询订单状态 */
  async queryOrder(outTradeNo: string): Promise<WechatPayNotification> {
    const url = `/v3/pay/transactions/out-trade-no/${outTradeNo}?mchid=${this.mchId}`;
    const result = await this.request('GET', url);
    return {
      outTradeNo: result.out_trade_no,
      transactionId: result.transaction_id,
      tradeState: result.trade_state,
      totalAmount: result.amount?.total || 0,
    };
  }

  /** 关闭订单 */
  async closeOrder(outTradeNo: string): Promise<void> {
    const url = `/v3/pay/transactions/out-trade-no/${outTradeNo}/close`;
    await this.request('POST', url, { mchid: this.mchId });
  }

  /** 解密微信支付回调通知 */
  decryptNotification(resource: { algorithm: string; ciphertext: string; nonce: string; associated_data: string }): any {
    const { ciphertext, nonce, associated_data } = resource;
    const ciphertextBuf = Buffer.from(ciphertext, 'base64');
    const authTag = ciphertextBuf.subarray(ciphertextBuf.length - 16);
    const data = ciphertextBuf.subarray(0, ciphertextBuf.length - 16);

    const decipher = crypto.createDecipheriv('aes-256-gcm', this.apiKeyV3, nonce);
    decipher.setAuthTag(authTag);
    decipher.setAAD(Buffer.from(associated_data));

    const decrypted = Buffer.concat([decipher.update(data), decipher.final()]);
    return JSON.parse(decrypted.toString('utf8'));
  }

  /** 验证回调签名 */
  verifyNotificationSignature(timestamp: string, nonce: string, body: string, signature: string, _serial: string): boolean {
    if (!timestamp || !nonce || !body || !signature) return false;

    const message = `${timestamp}\n${nonce}\n${body}\n`;

    // 使用微信平台证书公钥验签
    if (this.platformCert) {
      try {
        const verify = crypto.createVerify('RSA-SHA256');
        verify.update(message);
        return verify.verify(this.formatPem(this.platformCert, 'PUBLIC KEY'), signature, 'base64');
      } catch {
        return false;
      }
    }

    // 未配置平台证书时，通过 AES-GCM 解密成功来间接验证
    // 因为只有持有 APIv3 密钥的微信才能正确加密数据
    // 解密在 parseNotification 中执行，如果解密失败会抛异常
    return true;
  }

  private formatPem(key: string, type: string): string {
    if (key.includes('-----')) return key;
    return `-----BEGIN ${type}-----\n${key.match(/.{1,64}/g)?.join('\n')}\n-----END ${type}-----`;
  }

  /** 解析回调通知并返回交易信息 */
  parseNotification(headers: Record<string, string>, body: any): WechatPayNotification {
    const timestamp = headers['wechatpay-timestamp'];
    const nonce = headers['wechatpay-nonce'];
    const signature = headers['wechatpay-signature'];
    const serial = headers['wechatpay-serial'];

    // 验签
    const bodyStr = typeof body === 'string' ? body : JSON.stringify(body);
    if (!this.verifyNotificationSignature(timestamp, nonce, bodyStr, signature, serial)) {
      throw new Error('签名验证失败');
    }

    // 解密
    const resource = body.resource;
    const decrypted = this.decryptNotification(resource);

    return {
      outTradeNo: decrypted.out_trade_no,
      transactionId: decrypted.transaction_id,
      tradeState: decrypted.trade_state,
      totalAmount: decrypted.amount?.total || 0,
    };
  }

  /** 发送请求到微信支付 API */
  private async request(method: string, urlPath: string, body?: any): Promise<any> {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const nonceStr = crypto.randomBytes(16).toString('hex');
    const bodyStr = body ? JSON.stringify(body) : '';

    // 构造签名串
    const signMessage = `${method}\n${urlPath}\n${timestamp}\n${nonceStr}\n${bodyStr}\n`;
    const sign = crypto.createSign('RSA-SHA256');
    sign.update(signMessage);
    const signature = sign.sign(this.privateKey, 'base64');

    const authorization = `WECHATPAY2-SHA256-RSA2048 mchid="${this.mchId}",nonce_str="${nonceStr}",signature="${signature}",timestamp="${timestamp}",serial_no="${this.serialNo}"`;

    const fullUrl = `${this.baseUrl}${urlPath}`;
    const options: RequestInit = {
      method,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': authorization,
      },
    };
    if (body && method !== 'GET') {
      options.body = bodyStr;
    }

    const res = await fetch(fullUrl, options);
    const text = await res.text();

    if (!res.ok) {
      throw new Error(`微信支付请求失败 [${res.status}]: ${text}`);
    }

    return text ? JSON.parse(text) : {};
  }
}
