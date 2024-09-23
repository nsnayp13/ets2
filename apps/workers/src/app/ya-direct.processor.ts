import {Processor, WorkerHost} from "@nestjs/bullmq";
import {Job} from "bullmq";
import {BULL_QUEUES} from "@ets/config";
import {YaDirectAds, YadirectService} from "@ets/service";
import {Logger} from "@nestjs/common";
import {CreateRequestContext, EntityManager} from "@mikro-orm/postgresql";


@Processor(BULL_QUEUES.YADIRECT)
export class YaDirectProcessor extends WorkerHost {

  private logger = new Logger(YaDirectProcessor.name)

  constructor(private yadirectService: YadirectService, private em: EntityManager) {
    super();

  }

  @CreateRequestContext()
  async process(job: Job, token: string | undefined): Promise<any> {
    // return
    if (job.name === 'adsSuspend' || job.name === 'adsResume') {

      const ids = job.data.ids.splice(0, 10000);

      this.logger.debug(ids.length)

      const res = await (this.yadirectService.postUpdateItem(
        this.yadirectService.adsChangeActiveTpl(job.name === 'adsSuspend' ? 'suspend' : 'resume', ids), 'ads'))


      if (res.data.error) {
        throw new Error(res.data.error.error_detail);
      }

      // return res.data

      this.logger.debug(res.data)
      const resIds = res.data.result[job.name === 'adsSuspend' ? 'SuspendResults' : 'ResumeResults'].map(i => i.Id)

      for await(const resId of resIds) {
        const yaAds = await this.em.getRepository(YaDirectAds).findOne({adId: resId});
        yaAds.active = job.name === 'adsSuspend' ? false : true;
        this.em.persist(yaAds);
      }
      await this.em.flush()
      return res.data
    } else if (job.name === 'keysToQuote') {
      const res = (await this.yadirectService.postUpdateKeywords(job.data))
      if (res.data.error) {
        throw new Error(res.data.error.error_detail);
      }
      return res.data.result
    } else if (job.name === 'keysToDelete') {

      const ads = await this.em.getRepository(YaDirectAds).find({keywordsIds: {$overlap: job.data}})

      for await (let ad of ads) {

        ad.keywordsIds = [ad.keywordsIds[0]]
        this.em.persist(ad)
      }

      await this.em.flush()

      // const res = (await this.yadirectService.postDeleteKeywords(job.data))
      // if (res.data.error) {
      //   throw new Error(res.data.error.error_detail);
      // }
      // return res.data.result
    }


    return;
  }


}
