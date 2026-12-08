import 'dotenv/config';
import { initDatabase, resetStoreToSeed } from '../server/config/db';

async function main() {
  await initDatabase();
  const seeded = resetStoreToSeed();
  console.log(
    `Seeded ${seeded.categories.length} categories, ${seeded.products.length} products, ${seeded.coupons.length} coupons, ${seeded.banners.length} banners.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
