import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface CodeRecord {
  code: string;
  expireAt: number;
}

@Injectable()
export class SmsService {
  private uid: string;
  private key: string;
  private codeStore = new Map<string, CodeRecord>();

  constructor(private config: ConfigService) {
    this.uid = this.config.get('SMS_UID', '北京天鹏恒宇');
    this.key = this.config.get('SMS_KEY', '42D69C9B99C68BED59153D56A7C0FAE9');
  }

  /** 生成 6 位随机验证码 */
  generateCode(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  /** 发送短信验证码 */
  async sendCode(phone: string): Promise<boolean> {
    // 频率限制：60 秒内不能重复发送
    const existing = this.codeStore.get(phone);
    if (existing && existing.expireAt - Date.now() > 4 * 60 * 1000) {
      // 距离上次发送不到 60 秒（5分钟有效期 - 4分钟 = 1分钟内）
      throw new Error('发送过于频繁，请稍后再试');
    }

    const code = this.generateCode();
    const content = `【北京天鹏恒宇】您的验证码为${code}，5分钟内有效，请勿泄露给他人。`;

    // 调用中国短信网 API
    const url = `https://utf8api.smschinese.cn/?Uid=${encodeURIComponent(this.uid)}&Key=${this.key}&smsMob=${phone}&smsText=${encodeURIComponent(content)}`;

    try {
      const res = await fetch(url);
      const text = await res.text();
      const result = parseInt(text.trim(), 10);

      if (result > 0) {
        // 发送成功，缓存验证码，5 分钟有效
        this.codeStore.set(phone, { code, expireAt: Date.now() + 5 * 60 * 1000 });
        return true;
      } else {
        console.error(`短信发送失败，错误码: ${result}`);
        return false;
      }
    } catch (err: any) {
      console.error('短信发送异常:', err.message);
      return false;
    }
  }

  /** 校验验证码 */
  verifyCode(phone: string, code: string): boolean {
    const record = this.codeStore.get(phone);
    if (!record) return false;
    if (Date.now() > record.expireAt) {
      this.codeStore.delete(phone);
      return false;
    }
    if (record.code !== code) return false;
    // 验证成功后删除，防止重复使用
    this.codeStore.delete(phone);
    return true;
  }
}
