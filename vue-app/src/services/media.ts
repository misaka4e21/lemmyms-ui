import { lemmyApi, requestError } from "./api";

const videoExtension = /^(https?:)?\/\/[^"']*\.(?:mp4|webm|ogv)(?:[?#]|$)/i;
const audioExtension =
  /^(https?:)?\/\/[^"']*\.(?:mp3|wav|opus|ogg|m4a|flac|spx)(?:[?#]|$)/i;

export function isVideo(url: string) {
  return videoExtension.test(url);
}

export function isAudio(url: string) {
  return audioExtension.test(url);
}

export async function uploadImage(image: File) {
  const result = await lemmyApi.uploadImage({ image });
  if (result.state !== "success") throw requestError(result);
  return result.data.image_url;
}
