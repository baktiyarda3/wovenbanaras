import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting database seed...');

  // Seed Admin User
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@wovenbanaras.com';
  const existingAdmin = await prisma.user.findUnique({
    where: { email: adminEmail }
  });

  if (!existingAdmin) {
    await prisma.user.create({
      data: {
        email: adminEmail,
        firstName: 'Master',
        lastName: 'Artisan Admin',
        role: 'VIP',
        isActive: true,
      }
    });
    console.log(`Created default admin user: ${adminEmail}`);
  }

  // Seed Categories if empty
  const categoryCount = await prisma.category.count();
  if (categoryCount === 0) {
    await prisma.category.createMany({
      data: [
        {
          id: 'cat_katan_silk',
          name: 'Pure Katan Silk',
          slug: 'pure-katan-silk',
          description: 'Handcrafted pure Katan silk sarees with genuine gold brocade zari.',
          isActive: true,
        },
        {
          id: 'cat_organza_silk',
          name: 'Organza & Tissue',
          slug: 'organza-tissue',
          description: 'Ethereal sheer organza sarees with delicate kadwa embroidery.',
          isActive: true,
        },
        {
          id: 'cat_georgette',
          name: 'Banarasi Georgette',
          slug: 'banarasi-georgette',
          description: 'Flowing, lightweight georgette drapes for modern celebrations.',
          isActive: true,
        },
        {
          id: 'cat_chikankari',
          name: 'Handcrafted Chikankari',
          slug: 'handcrafted-chikankari',
          description: 'Lucknowi chikankari paired with traditional Banarasi borders.',
          isActive: true,
        },
      ]
    });
    console.log('Seeded default categories.');
  }

  // Seed Settings if empty
  const settingsCount = await prisma.settings.count();
  if (settingsCount === 0) {
    await prisma.settings.create({
      data: {
        id: 'store_general',
        storeName: 'Woven Banaras',
        supportEmail: 'care@wovenbanaras.com',
        supportPhone: '+91 98765 43210',
        currency: 'INR',
        settingsJson: {
          tagline: 'Handcrafted Heritage Banarasi Sarees',
          symbol: '₹',
        }
      }
    });
    console.log('Seeded default store settings.');
  }

  console.log('Database seeding completed successfully.');
}

main()
  .catch((e) => {
    console.error('Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
