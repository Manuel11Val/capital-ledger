# `capital-widget` Edge Function (Supabase Free Tier)

Sirve el resumen financiero a los widgets de Scriptable (`GET`) y permite registrar gastos rápidos desde Atajos de Apple (`POST`).

## Separación de token Lectura vs Escritura (Free Tier)

Por compatibilidad, si solo existe la fila `capital_widget` en `public.bank_cron_secrets`, funciona tanto para `GET` como para `POST`.

Cuando quieras que el token del widget de Scriptable sea **estrictamente de solo lectura**, inserta un segundo secreto dedicado para los `POST` desde el SQL Editor de Supabase:

```sql
insert into public.bank_cron_secrets (id, secret)
values ('capital_widget_write', encode(gen_random_bytes(32), 'hex'))
on conflict (id) do update set secret = excluded.secret;
```

Después actualiza tu Atajo de Apple para enviar la cabecera `x-widget-write-token: <nuevo_token>` (y deja tu widget de Scriptable con `x-widget-token` en Keychain de iOS).
