import { Intro } from "@/components/intro/intro";
import { Contact } from "@/components/now/contact";
import { Ending } from "@/components/now/ending";
import { Knew } from "@/components/now/knew";
import { Machine } from "@/components/now/machine";
import { Missing } from "@/components/now/missing";
import { OldLinks } from "@/components/now/old-links";
import { Reviews } from "@/components/now/reviews";
import { Year } from "@/components/now/year";

export default function Home() {
  return (
    <div className="story dark">
      <OldLinks />
      <Intro part="night" then="knew" />
      <Knew />
      <Year />
      <Contact />
      <Missing />
      <Reviews />
      <Machine />
      <Ending />
    </div>
  );
}
