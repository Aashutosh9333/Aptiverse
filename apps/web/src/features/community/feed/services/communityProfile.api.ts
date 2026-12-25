// Signed-in member's community profile data (stats + following).
import { communityApi } from "../../services/community.api";
export const communityProfileApi = {
  myStats: communityApi.myStats,
  myFollowing: communityApi.myFollowing,
  myBookmarks: communityApi.myBookmarks,
};
