import { Intro } from "@/components/intro/intro";
import { Board } from "@/components/look/board";
import { Contact } from "@/components/look/contact";
import { Draw } from "@/components/look/draw";
import { Ending } from "@/components/look/ending";
import { Field } from "@/components/look/field";
import { Machine } from "@/components/look/machine";
import { OldLinks } from "@/components/look/old-links";
import { Questions } from "@/components/look/questions";
import { Turn } from "@/components/look/turn";
import { Year } from "@/components/look/year";

export default function Home() {
  return (
    <div className="story dark">
      <OldLinks />
      <Intro part="night" then="knew" />
      <Board />
      <Year />
      <Questions />
      <Field />
      <Draw />
      <Contact />
      <Turn />
      <Machine />
      <Ending />
    </div>
  );
}
