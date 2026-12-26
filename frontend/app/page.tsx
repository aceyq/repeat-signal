import { Back } from "@/components/story/back";
import { Deal } from "@/components/story/deal";
import { Doubt } from "@/components/story/doubt";
import { NextOne } from "@/components/story/next-one";
import { Opening } from "@/components/story/opening";
import { Predict } from "@/components/story/predict";
import { RecordToField } from "@/components/story/record-to-field";
import { Use } from "@/components/story/use";
import { Where } from "@/components/story/where";

/** Without JavaScript the pinned scenes unfold into ordinary text. */
const PLAIN = `.stage{height:auto!important}.stage-pin{position:static!important;height:auto!important;overflow:visible!important}.stage-pin *{position:static!important;transform:none!important}.stage-pin canvas,.stage-pin button{display:none}.beats{display:block}.beat{opacity:1!important;margin-bottom:2.5rem}`;

export default function Home() {
  return (
    <div className="story dark">
      <noscript>
        <style dangerouslySetInnerHTML={{ __html: PLAIN }} />
      </noscript>
      <Opening />
      <RecordToField />
      <Predict />
      <Deal />
      <NextOne />
      <Where />
      <Doubt />
      <Use />
      <Back />
    </div>
  );
}
