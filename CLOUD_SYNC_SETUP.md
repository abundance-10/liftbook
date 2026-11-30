# Liftbook cloud synchronization setup

Liftbook currently stores training records locally on each device.
This guide prepares optional Supabase synchronization.

## One-time setup

1. Sign in at https://supabase.com/ using your GitHub account.
2. Create a free Supabase project named `liftbook-sync`.
3. In Supabase, open SQL Editor and run `cloud-sync-schema.sql`.
4. In Authentication, enable email login.
5. Configure your Site URL as `https://abundance-10.github.io/liftbook/`.
6. Obtain the **Project URL** and **publishable key**.
7. **Never** copy or publish the service-role, secret, or database password.

## Future app integration

The planned Liftbook interface will request a one-time email sign-in
on each device. Both devices must sign in with the same email identity.
Each saved session, gym branch, and equipment profile will sync
independently. Existing local history must be migrated cautiously and
only after users can review the import. Backups stay available.

**Cloud syncing is not enabled yet.** The Supabase project and
publishable configuration must be connected first.

## Security and cost

- GitHub Pages hosts only public application code.
- Supabase holds private workout data with per-user row-level security.
- Public project URL and publishable key may appear in browser code.
- Secret API keys or database passwords must never appear in GitHub.
- Supabase Free projects can pause after a week of inactivity.
- Browser storage remains the offline fallback.
