import { seedCatalogData } from './catalog'
import { seedEngagementData } from './engagement'
import { seedOrdersAndPayments } from './orders'
import { seedCarbonFactors, seedUsersAndFarmerData, type SeedDb } from './reference-and-users'
import { seedSupportAndAuditData } from './support'

export async function seedAll(db: SeedDb, now = new Date()) {
  await seedCarbonFactors(db)
  await seedUsersAndFarmerData(db, now)
  await seedCatalogData(db, now)
  await seedOrdersAndPayments(db, now)
  await seedEngagementData(db, now)
  await seedSupportAndAuditData(db, now)
}
