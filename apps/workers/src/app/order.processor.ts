import {Processor, WorkerHost} from "@nestjs/bullmq";
import {Job} from "bullmq";


@Processor('ORDER')
export class OrderProcessor extends WorkerHost {


  process(job: Job, token: string | undefined): Promise<any> {
    return;
  }

}
