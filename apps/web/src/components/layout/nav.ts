import {
  BookOpen, Briefcase, FolderGit2, GitPullRequest, Home, LibraryBig,
  Inbox, NotebookPen, Users, type LucideIcon,
} from "lucide-react";

export interface NavItem { label: string; href: string; icon: LucideIcon }

export const nav: NavItem[] = [
  { label: "Home", href: "/home", icon: Home },
  { label: "Learn", href: "/learn", icon: BookOpen },
  { label: "Workspace", href: "/workspace", icon: NotebookPen },
  { label: "Library", href: "/library", icon: LibraryBig },
  { label: "Projects", href: "/projects", icon: FolderGit2 },
  { label: "Open Source", href: "/open-source", icon: GitPullRequest },
  { label: "Community", href: "/community", icon: Users },
  { label: "Career", href: "/career", icon: Briefcase },
  { label: "Inbox", href: "/inbox", icon: Inbox },
];

export type ShellPanel = "search" | "create" | "ai" | "notifications" | "account";
