import { Intro } from "@/components/intro/intro";
import { Back } from "@/components/story/back";
import { Deal } from "@/components/story/deal";
import { Doubt } from "@/components/story/doubt";
import { NextOne } from "@/components/story/next-one";
import { Predict } from "@/components/story/predict";
import { Use } from "@/components/story/use";
import { Where } from "@/components/story/where";

export default function Home() {
  return (
    <div className="story dark">
      <Intro />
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
