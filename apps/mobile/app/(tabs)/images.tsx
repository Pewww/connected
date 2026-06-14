import { Redirect } from "expo-router";

export default function ImagesRoute() {
  return <Redirect href={"/memories" as never} />;
}
