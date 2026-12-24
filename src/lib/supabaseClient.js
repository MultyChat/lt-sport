import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://qyuaicmnhfazpnvmvkoz.supabase.co'
const supabaseAnonKey = 'sb_publishable_DMCR_FfLhdGpHqzvUyNYfA_Hgrzr-7s'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Servicios propios (carpeta supabase/functions).
export const URL_SERVICIOS = `${supabaseUrl}/functions/v1`
