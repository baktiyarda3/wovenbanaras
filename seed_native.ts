import { PGlite } from '@electric-sql/pglite';

async function seedNative() {
  console.log('Seeding PGlite database natively...');
  const pglite = new PGlite('./pgdata');

  // 1. Seed Admin User
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@wovenbanaras.com';
  
  const existingUserRes = await pglite.query(
    'SELECT * FROM "User" WHERE email = $1 LIMIT 1;',
    [adminEmail]
  );

  if (existingUserRes.rows.length === 0) {
    await pglite.query(
      `INSERT INTO "User" (id, email, "firstName", "lastName", role, "isActive", "createdAt", "updatedAt") 
       VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW());`,
      ['usr_admin', adminEmail, 'Master', 'Artisan Admin', 'VIP', true]
    );
    console.log(`Created default admin user: ${adminEmail}`);
  } else {
    console.log(`Admin user ${adminEmail} already exists.`);
  }

  // 2. Seed Categories
  const categoryCountRes = await pglite.query('SELECT COUNT(*)::int as count FROM "Category";');
  const categoryCount = categoryCountRes.rows[0]?.count || 0;

  if (categoryCount === 0) {
    const categories = [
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
    ];

    for (const cat of categories) {
      await pglite.query(
        `INSERT INTO "Category" (id, name, slug, description, "isActive", "createdAt", "updatedAt") 
         VALUES ($1, $2, $3, $4, $5, NOW(), NOW());`,
        [cat.id, cat.name, cat.slug, cat.description, cat.isActive]
      );
    }
    console.log('Seeded default categories.');
  } else {
    console.log('Categories already seeded.');
  }

  // 3. Seed Settings
  const settingsCountRes = await pglite.query('SELECT COUNT(*)::int as count FROM "Settings";');
  const settingsCount = settingsCountRes.rows[0]?.count || 0;

  if (settingsCount === 0) {
    const settingsJson = JSON.stringify({
      tagline: 'Handcrafted Heritage Banarasi Sarees',
      symbol: '₹',
    });

    await pglite.query(
      `INSERT INTO "Settings" (id, "storeName", "supportEmail", "supportPhone", currency, "settingsJson", "createdAt", "updatedAt") 
       VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW());`,
      [
        'store_general',
        'Woven Banaras',
        'care@wovenbanaras.com',
        '+91 98765 43210',
        'INR',
        settingsJson,
      ]
    );
    console.log('Seeded default store settings.');
  } else {
    console.log('Store settings already seeded.');
  }

  await pglite.close();
  console.log('Native seeding completed successfully.');
}

seedNative().catch((err) => {
  console.error('Error during native seeding:', err);
  process.exit(1);
});
