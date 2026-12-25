import { communityApi } from "./community.api";
export const bookmarksApi = {
  bookmark: communityApi.bookmarkThread,
  unbookmark: communityApi.unbookmarkThread,
  mine: communityApi.myBookmarks,
};
