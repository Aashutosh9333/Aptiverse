import { communityApi } from "./community.api";
export const acceptedAnswersApi = {
  accept: communityApi.acceptAnswer,
  remove: communityApi.removeAcceptedAnswer,
};
