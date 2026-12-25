import { communityApi } from "./community.api";
export const subscriptionsApi = {
  subscribe: communityApi.subscribeThread,
  unsubscribe: communityApi.unsubscribeThread,
};
