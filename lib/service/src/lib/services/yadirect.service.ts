import {Injectable} from "@nestjs/common";
import {HttpService} from "@nestjs/axios";
import {firstValueFrom} from "rxjs";
import {YaDirectAds} from "../entity_new";
import {EntityManager} from "@mikro-orm/postgresql";

// Получить новый токен https://oauth.yandex.ru/authorize?response_type=token&client_id=2c073ff78ee9411ead90ab436ec1a4e8


@Injectable()
export class YadirectService {
  private readonly login = 'etsgroup-ru';
  private readonly token = 'y0_AgAAAAAd5ptoAAYa_wAAAAEPWNhTAADpwV-F4LhLL6zYmnvwzbCMemp6Cg';

  public readonly titleMinLength = 20;
  public readonly titleLength = 56;
  public readonly titleAddLength = 30;
  public readonly descriptionLength = 81;


  constructor(private readonly httpService: HttpService, private em: EntityManager) {
  }


  async getAds(): Promise<YaDirectAds[]> {
    return this.em.getRepository(YaDirectAds).find({
      adId: {$ne: null},
      handStopped: false
    }, {populate: ['product.brand']});
  }

  async getAdsByFilterYa(): Promise<YaDirectAds[]> {
    const ids = await this.em.execute(`select distinct on(ya.id)  ya.id  from offer_stock_mv  o
        left join prdt.product p on p.id = o.product_id
        left join prdt.product cr on  case when o.group_id<0 then cr.id = p.id else cr.cross_group_id = p.cross_group_id end
        left join ya_direct_ads ya on ya.product_id = cr.id

        where ya.id is not null and price>=1500 and offer_product_count<4 and offer_cross_count<10`)

    return this.em.getRepository(YaDirectAds).find({
      id: {$in: ids.map(i => i.id)},
      adId: {$ne: null},
      handStopped: false
    }, {populate: ['product.brand']});

  }


  adsChangeActiveTpl(method: 'suspend' | 'resume', ids: number[]) {
    return {
      "method": method,
      "params": {
        "SelectionCriteria": {
          "Ids": ids.map(i => +i)
        }
      }
    }
  }


  postDeleteKeywords(ids: number[]) {
    return firstValueFrom(this.httpService.post<{
      result?: any, error?: any
    }>(`https://api.direct.yandex.com/json/v501/keywords`, {
      "method": 'delete',
      "params": {
        "SelectionCriteria": {"Ids": ids}
      }
    }, {
      headers:
        {
          'Authorization': `Bearer ${this.token}`,
          'Client-Login': this.login
        }
    }))
  }

  postUpdateKeywords(keywords: { id: number, keyword: string }[]) {
    return firstValueFrom(this.httpService.post<{
      result?: any, error?: any
    }>(`https://api.direct.yandex.com/json/v501/keywords`, {
      "method": 'update',
      "params": {
        "Keywords": keywords.map(k => ({"Id": k.id, "Keyword": k.keyword}))
      }
    }, {
      headers:
        {
          'Authorization': `Bearer ${this.token}`,
          'Client-Login': this.login
        }
    }))
  }


  getCompanyTpl(name: string, startDate: string) {
    return {
      "Name": name,
      "StartDate": startDate,

      "UnifiedCampaign": {
        "PackageBiddingStrategy": {
          "StrategyId": 241419815,
          "Platforms": {
            "SearchResult": "YES",
            "ProductGallery": "NO",
            "Maps": "NO",
            "SearchOrganizationList": "NO",
            "Network": "NO"
          }
        },
        "Settings": [
          {
            "Option": "ADD_METRICA_TAG",
            "Value": "YES"
          },
          {
            "Option": "ENABLE_COMPANY_INFO",
            "Value": "YES"
          },
          {
            "Option": "ENABLE_AREA_OF_INTEREST_TARGETING",
            "Value": "YES"
          }
        ],
        "NegativeKeywordSharedSetIds": {
          "Items": [
            50497833
          ]
        }
      }
    }
  }

  getAddCompanyTpl(companiesTpl: any[]) {
    return {
      "method": "add",
      "params": {
        "Campaigns": companiesTpl
      }
    }
  }


  postCreateItem(data: any, name: 'campaigns' | 'adgroups' | 'ads' | 'keywords') {
    return firstValueFrom(this.httpService.post<{
      result: { AddResults: { Id: number }[] }
    }>(`https://api.direct.yandex.com/json/v501/${name}`, data, {
      headers:
        {
          'Authorization': `Bearer ${this.token}`,
          'Client-Login': this.login
        }
    }))
  }


  postUpdateItem(data: any, name: 'ads') {
    return firstValueFrom(this.httpService.post<{
      result?: { ResumeResults?: { Id: number }[], SuspendResults?: { Id: number }[] }, error?: any
    }>(`https://api.direct.yandex.com/json/v501/${name}`, data, {
      headers:
        {
          'Authorization': `Bearer ${this.token}`,
          'Client-Login': this.login
        }
    }))
  }


  getGroupTpl(companyId: number, names: string[]) {
    return {
      "method": "add",
      "params": {
        "AdGroups": names.map(n => ({
          "Name": n,
          "CampaignId": companyId,
          "RegionIds": [225],
          "TrackingParams": "from=direct&ad={ad_id}"
        }))
      }
    }
  }


  getKeysTpl(keys: { groupId: number, keyword: string }[]) {
    return {
      "method": "add",
      "params": {
        "Keywords": keys.map(k => ({
          "Keyword": k.keyword,
          "AdGroupId": k.groupId
        }))
      }
    }
  }


  getAdsTpl(ads: { groupId: number, title: string, text: string, href: string, title2: string }[]) {
    return {
      "method": "add",
      "params": {
        "Ads": ads.map(ad => ({
          "AdGroupId": ad.groupId,
          "TextAd": {
            "Title": ad.title,
            "Title2": ad.title2,
            "Text": ad.text,
            // "Mobile":"YES",
            "Href": ad.href,
            //"BusinessId": 83568589183,
            "SitelinkSetId": 1369549291
          }
        }))
      }
    }
  }


  createCompanyresult = {
    "result": {
      "AddResults": [
        {
          "Id": 114087615
        }
      ]
    }
  }


  createGroup = {
    "method": "add",
    "params": {
      "AdGroups": [
        {
          "Name": "TEST ER 13101212",
          "CampaignId": 114087615,
          "RegionIds": [0],
          "TrackingParams": "from=direct&ad={ad_id}"
        }
      ]
    }
  }


  createAds = {
    "method": "add",
    "params": {
      "Ads": [
        {
          "AdGroupId": 5489062385,
          "TextAd": {
            "Title": "Заголовок",
            "Text": "Описание",
            // "Mobile":"YES",
            "Href": "https://etsgroup.ru"
          }
        }
      ]
    }
  }


}
