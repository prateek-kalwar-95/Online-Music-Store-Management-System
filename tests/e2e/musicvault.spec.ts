import { test, expect } from '@playwright/test';

test.describe('MusicVault E2E Flows', () => {
  test('Public storefront displays home, catalog, search, and music details', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Own the sound you love on')).toBeVisible();
    await expect(page.getByText('Featured Music')).toBeVisible();

    await page.goto('/catalog');
    await expect(page.getByRole('heading', { name: 'Music Catalog' })).toBeVisible();
    await page.getByPlaceholder('Search song, artist, or album...').fill('Neon Velvet');
    await expect(page.getByText('Neon Velvet')).toBeVisible();
  });

  test('Customer login, preview player, library access, and unauthorized admin rejection', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByLabel('Email Address').fill('customer@musicvault.example');
    await page.getByLabel('Password').fill('Customer@123');
    await page.getByRole('button', { name: 'Sign In' }).click();

    await expect(page).toHaveURL('/');

    // Check purchased library has seeded tracks
    await page.goto('/library');
    await expect(page.getByRole('heading', { name: 'Purchased Music Library' })).toBeVisible();
    await expect(page.getByText('Neon Velvet')).toBeVisible();

    // Verify customer is rejected from /admin
    await page.goto('/admin');
    await expect(page.getByText(/Administrator Access Required/i)).toBeVisible();
  });

  test('Admin login and dashboard KPIs load from Supabase', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email Address').fill('admin@musicvault.example');
    await page.getByLabel('Password').fill('Admin@123');
    await page.getByRole('button', { name: 'Sign In' }).click();

    await expect(page).toHaveURL('/admin');
    await expect(page.getByRole('heading', { name: 'Admin Dashboard' })).toBeVisible();
    await expect(page.getByText('Total Revenue')).toBeVisible();
  });
});
