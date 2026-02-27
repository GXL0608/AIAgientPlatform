import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface WechatUserInfo {
  openid: string;
  nickname: string;
  headimgurl: string;
  unionid?: string;
}

@Injectable()
export class WechatService {
  private appId: string;
  private appSecret: string;

  constructor(private config: ConfigService) {
    this.appId = this.config.get('WECHAT_APP_ID', '');
    this.appSecret = this.config.get('WECHAT_APP_SECRET', '');
  }

  /** 用授权 code 换取 access_token 和 openid */
  async getAccessToken(code: string): Promise<{ accessToken: string; openid: string }> {
    const url = `https://api.weixin.qq.com/sns/oauth2/access_token?appid=${this.appId}&secret=${this.appSecret}&code=${code}&grant_type=authorization_code`;
    const res = await fetch(url);
    const data: any = await res.json();
    if (data.errcode) {
      throw new Error(`微信授权失败: ${data.errmsg} (${data.errcode})`);
    }
    return { accessToken: data.access_token, openid: data.openid };
  }

  /** 用 access_token 获取用户信息 */
  async getUserInfo(accessToken: string, openid: string): Promise<WechatUserInfo> {
    const url = `https://api.weixin.qq.com/sns/userinfo?access_token=${accessToken}&openid=${openid}&lang=zh_CN`;
    const res = await fetch(url);
    const data: any = await res.json();
    if (data.errcode) {
      throw new Error(`获取微信用户信息失败: ${data.errmsg} (${data.errcode})`);
    }
    return {
      openid: data.openid,
      nickname: data.nickname || '',
      headimgurl: data.headimgurl || '',
      unionid: data.unionid,
    };
  }

  /** 生成微信 OAuth 授权 URL（Web 端扫码登录） */
  getAuthUrl(redirectUri: string, state = 'login'): string {
    const encodedUri = encodeURIComponent(redirectUri);
    return `https://open.weixin.qq.com/connect/qrconnect?appid=${this.appId}&redirect_uri=${encodedUri}&response_type=code&scope=snsapi_login&state=${state}#wechat_redirect`;
  }

  /** 是否已配置微信登录 */
  isConfigured(): boolean {
    return !!(this.appId && this.appSecret);
  }
}
