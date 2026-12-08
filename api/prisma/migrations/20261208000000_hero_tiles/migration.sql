-- AlterTable
ALTER TABLE `Settings` ADD COLUMN `heroTiles` JSON NULL;

-- Starting cards beside the home page photo. Pictures are added in the admin.
UPDATE `Settings` SET `heroTiles` = JSON_ARRAY(
  JSON_OBJECT('heading', 'Handcrafted Elegance.', 'text', 'Artisan bags & statement accessories.', 'linkLabel', 'Shop Fashion', 'href', '/shop?category=fashion-and-accessories', 'imageKey', NULL),
  JSON_OBJECT('heading', 'Soothing Daily Rituals.', 'text', 'Calming skincare & wellness.', 'linkLabel', 'Shop Beauty', 'href', '/shop?category=beauty-and-wellness', 'imageKey', NULL)
) WHERE `heroTiles` IS NULL;
