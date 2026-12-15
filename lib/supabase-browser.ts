import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dessavbytgxyygeohjrn.supabase.co';
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_B_ZVkMMl_t73o3CsKRr8Nw_HK47IQXl';

export const supabase = createClient(url, publishableKey);
