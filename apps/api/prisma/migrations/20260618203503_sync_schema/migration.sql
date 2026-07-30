/*
  Warnings:

  - You are about to drop the column `category_id` on the `services` table. All the data in the column will be lost.
  - You are about to drop the column `description` on the `services` table. All the data in the column will be lost.
  - You are about to drop the column `duration_minutes` on the `services` table. All the data in the column will be lost.
  - You are about to drop the column `name` on the `services` table. All the data in the column will be lost.
  - You are about to drop the column `price` on the `services` table. All the data in the column will be lost.
  - You are about to drop the column `specialties` on the `specialist_profiles` table. All the data in the column will be lost.
  - You are about to drop the `service_categories` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `global_service_id` to the `services` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "service_categories" DROP CONSTRAINT "service_categories_tenant_id_fkey";

-- DropForeignKey
ALTER TABLE "services" DROP CONSTRAINT "services_category_id_fkey";

-- DropIndex
DROP INDEX "services_tenant_id_category_id_idx";

-- AlterTable
ALTER TABLE "services" DROP COLUMN "category_id",
DROP COLUMN "description",
DROP COLUMN "duration_minutes",
DROP COLUMN "name",
DROP COLUMN "price",
ADD COLUMN     "global_service_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "specialist_profiles" DROP COLUMN "specialties";

-- DropTable
DROP TABLE "service_categories";

-- CreateTable
CREATE TABLE "global_service_categories" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "TenantType" NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "global_service_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "global_services" (
    "id" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,

    CONSTRAINT "global_services_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "specialist_services" (
    "id" TEXT NOT NULL,
    "specialist_id" TEXT NOT NULL,
    "service_id" TEXT NOT NULL,
    "duration_minutes" INTEGER NOT NULL DEFAULT 30,
    "price" DECIMAL(12,0) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "specialist_services_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "client_profiles" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "client_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "global_services_name_key" ON "global_services"("name");

-- CreateIndex
CREATE INDEX "specialist_services_specialist_id_idx" ON "specialist_services"("specialist_id");

-- CreateIndex
CREATE INDEX "specialist_services_service_id_idx" ON "specialist_services"("service_id");

-- CreateIndex
CREATE UNIQUE INDEX "specialist_services_specialist_id_service_id_key" ON "specialist_services"("specialist_id", "service_id");

-- CreateIndex
CREATE UNIQUE INDEX "client_profiles_tenant_id_user_id_key" ON "client_profiles"("tenant_id", "user_id");

-- CreateIndex
CREATE INDEX "services_tenant_id_global_service_id_idx" ON "services"("tenant_id", "global_service_id");

-- AddForeignKey
ALTER TABLE "global_services" ADD CONSTRAINT "global_services_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "global_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "services" ADD CONSTRAINT "services_global_service_id_fkey" FOREIGN KEY ("global_service_id") REFERENCES "global_services"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "specialist_services" ADD CONSTRAINT "specialist_services_specialist_id_fkey" FOREIGN KEY ("specialist_id") REFERENCES "specialist_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "specialist_services" ADD CONSTRAINT "specialist_services_service_id_fkey" FOREIGN KEY ("service_id") REFERENCES "services"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_profiles" ADD CONSTRAINT "client_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_profiles" ADD CONSTRAINT "client_profiles_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
