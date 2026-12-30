-- Rename "article" naming to "news" across the CreatorArticle/ProjectArticle models.
-- Uses RENAME so existing rows are preserved (not dropped and recreated).

ALTER TABLE "creator_article" RENAME TO "creator_news";
ALTER TABLE "creator_news" RENAME CONSTRAINT "creator_article_pkey" TO "creator_news_pkey";
ALTER TABLE "creator_news" RENAME CONSTRAINT "creator_article_profileId_fkey" TO "creator_news_profileId_fkey";

ALTER TABLE "project_article" RENAME TO "project_news";
ALTER TABLE "project_news" RENAME COLUMN "articleName" TO "newsName";
ALTER TABLE "project_news" RENAME COLUMN "articleUrl" TO "newsUrl";
ALTER TABLE "project_news" RENAME CONSTRAINT "project_article_pkey" TO "project_news_pkey";
ALTER TABLE "project_news" RENAME CONSTRAINT "project_article_projectId_fkey" TO "project_news_projectId_fkey";
