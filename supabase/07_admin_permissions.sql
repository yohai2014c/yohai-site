-- ============================================================================
-- 07_admin_permissions.sql: more permissions for admins, and an editable About page
-- Run in the Supabase SQL Editor AFTER 01 to 06. Safe to run more than once.
--
-- What changes
--   * Admins can edit any community post (they could already delete any post,
--     and create, edit and delete any project).
--   * Admins can edit site settings (this was Owner-only).
--   * Admins can promote a regular user to Admin. Everything else about roles
--     stays Owner-only: demoting an Admin, banning an Admin, anything to do
--     with the Owner account.
--   * New table site_content holds text pages. Anyone can read it; only Admin
--     and Owner can write. The About page reads the row with key 'about'.
--   * Contact messages need nothing new: Admin and Owner can already read and
--     delete them (05_contact_messages.sql).
-- ============================================================================

-- 1. Editable site text -------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.site_content (
  key TEXT PRIMARY KEY CHECK (char_length(key) BETWEEN 1 AND 40),
  title TEXT NOT NULL DEFAULT '' CHECK (char_length(title) <= 120),
  body TEXT NOT NULL DEFAULT '' CHECK (char_length(body) <= 6000),
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.site_content ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.site_content TO anon, authenticated;
GRANT INSERT, UPDATE ON public.site_content TO authenticated;

DROP POLICY IF EXISTS site_content_select_public ON public.site_content;
CREATE POLICY site_content_select_public ON public.site_content
  FOR SELECT USING (true);

DROP POLICY IF EXISTS site_content_insert_staff ON public.site_content;
CREATE POLICY site_content_insert_staff ON public.site_content
  FOR INSERT TO authenticated
  WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS site_content_update_staff ON public.site_content;
CREATE POLICY site_content_update_staff ON public.site_content
  FOR UPDATE TO authenticated
  USING (public.is_staff())
  WITH CHECK (public.is_staff());

-- 2. Admins can edit any community post ---------------------------------------
DROP POLICY IF EXISTS posts_update_staff ON public.community_posts;
CREATE POLICY posts_update_staff ON public.community_posts
  FOR UPDATE TO authenticated
  USING (public.is_staff())
  WITH CHECK (public.is_staff());

-- Only the text of a post may change; who wrote it and when stay fixed.
CREATE OR REPLACE FUNCTION public.guard_post_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.author_id IS DISTINCT FROM OLD.author_id
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Only the text of a post can be edited.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_post_columns ON public.community_posts;
CREATE TRIGGER trg_guard_post_columns
BEFORE UPDATE ON public.community_posts
FOR EACH ROW
EXECUTE FUNCTION public.guard_post_columns();

GRANT UPDATE ON public.community_posts TO authenticated;

-- 3. Admins can edit site settings (was Owner-only) ---------------------------
DROP POLICY IF EXISTS site_links_update_owner ON public.site_links;
DROP POLICY IF EXISTS site_links_update_staff ON public.site_links;
CREATE POLICY site_links_update_staff ON public.site_links
  FOR UPDATE TO authenticated
  USING (public.is_staff())
  WITH CHECK (public.is_staff());

-- 4. Admins can promote regular users to Admin --------------------------------
CREATE OR REPLACE FUNCTION public.guard_profile_sensitive_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_role TEXT;
BEGIN
  -- Allow service_role or internal postgres sessions
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT role INTO caller_role FROM public.profiles WHERE id = auth.uid();

  IF NEW.role IS DISTINCT FROM OLD.role THEN
    IF caller_role = 'owner' THEN
      IF OLD.role = 'owner' AND NEW.role <> 'owner' THEN
        RAISE EXCEPTION 'The Owner role cannot be downgraded.';
      END IF;
    ELSIF caller_role = 'admin'
          AND OLD.role = 'user' AND NEW.role = 'admin'
          AND public.is_staff() THEN
      NULL; -- an active Admin promoting a regular user: allowed
    ELSE
      RAISE EXCEPTION 'Admins can only promote regular users to Admin. The Owner manages every other role change.';
    END IF;
  END IF;

  -- Staff can ban regular users; only the Owner can ban admins.
  IF NEW.is_banned IS DISTINCT FROM OLD.is_banned THEN
    IF caller_role NOT IN ('admin', 'owner') THEN
      RAISE EXCEPTION 'Only Admin or Owner can modify ban status.';
    END IF;
    IF OLD.role = 'owner' THEN
      RAISE EXCEPTION 'The Owner account cannot be banned.';
    END IF;
    IF OLD.role = 'admin' AND caller_role <> 'owner' THEN
      RAISE EXCEPTION 'Only the Owner can ban or unban an Admin.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.manage_admin(target_user UUID, make_admin BOOLEAN)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_role TEXT;
  target_role TEXT;
BEGIN
  SELECT role INTO caller_role FROM public.profiles
  WHERE id = auth.uid() AND is_banned = FALSE;

  IF caller_role IS NULL OR caller_role NOT IN ('admin', 'owner') THEN
    RAISE EXCEPTION 'Access denied: admin privileges required.';
  END IF;

  SELECT role INTO target_role FROM public.profiles WHERE id = target_user;
  IF target_role IS NULL THEN
    RAISE EXCEPTION 'Target user profile does not exist.';
  END IF;

  IF target_role = 'owner' THEN
    RAISE EXCEPTION 'Cannot modify the Owner account role.';
  END IF;

  -- Admins may only promote a regular user. Demoting is for the Owner.
  IF caller_role = 'admin' AND (NOT make_admin OR target_role <> 'user') THEN
    RAISE EXCEPTION 'Admins can only promote regular users to Admin. Only the Owner can remove an Admin.';
  END IF;

  UPDATE public.profiles
  SET role = CASE WHEN make_admin THEN 'admin' ELSE 'user' END
  WHERE id = target_user;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.manage_admin(UUID, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.manage_admin(UUID, BOOLEAN) TO authenticated;
