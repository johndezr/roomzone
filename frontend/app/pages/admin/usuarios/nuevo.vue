<script setup lang="ts">
import { ref, reactive } from 'vue';
import * as z from 'zod';
import { toast } from 'vue-sonner';
import { Input } from '~/components/ui/input';
import { Label } from '~/components/ui/label';
import { Button } from '~/components/ui/button';
import { Alert, AlertDescription } from '~/components/ui/alert';
import { extractMessage } from '~/utils/api-error';

const { createUser } = useAdmin();

const schema = z.object({
  email: z.string().email({ message: 'El email no tiene un formato válido.' }),
  firstName: z.string().min(1, { message: 'El nombre es obligatorio.' }).max(100),
  lastName: z.string().min(1, { message: 'Los apellidos son obligatorios.' }).max(100),
  phone: z.string().max(30).optional(),
  role: z.enum(['USER', 'ADMIN']),
});

const form = reactive({
  email: '',
  firstName: '',
  lastName: '',
  phone: '',
  role: 'USER' as 'USER' | 'ADMIN',
});

const errors = reactive<{
  email?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  role?: string;
  _global?: string;
}>({});

const loading = ref(false);

function clearErrors() {
  errors.email = undefined;
  errors.firstName = undefined;
  errors.lastName = undefined;
  errors.phone = undefined;
  errors.role = undefined;
  errors._global = undefined;
}

async function onSubmit() {
  clearErrors();

  const result = schema.safeParse({
    ...form,
    email: form.email.trim().toLowerCase(),
    firstName: form.firstName.trim(),
    lastName: form.lastName.trim(),
    phone: form.phone.trim() || undefined,
  });

  if (!result.success) {
    for (const issue of result.error.issues) {
      const field = issue.path[0] as keyof typeof errors;
      if (field && !errors[field]) errors[field] = issue.message;
    }
    return;
  }

  loading.value = true;
  try {
    const user = await createUser(result.data);
    toast.success(`Usuario creado. Credenciales enviadas a ${user.email}.`);
    await navigateTo('/admin/usuarios');
  } catch (err: unknown) {
    const status = (err as { statusCode?: number }).statusCode;
    if (status === 409) {
      errors.email = 'Ya existe un usuario con ese email.';
    } else {
      errors._global = extractMessage(err, 'No se pudo crear el usuario.');
    }
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <main class="mx-auto max-w-xl px-4 py-8">
    <div class="mb-6 flex items-center gap-2">
      <NuxtLink
        to="/admin/usuarios"
        class="text-sm text-muted-foreground hover:text-foreground"
      >
        Usuarios
      </NuxtLink>
      <span class="text-muted-foreground">/</span>
      <span class="text-sm font-medium">Nuevo usuario</span>
    </div>

    <h1 class="mb-6 text-xl font-semibold">Nuevo usuario</h1>

    <form class="space-y-4" novalidate @submit.prevent="onSubmit">
      <Alert v-if="errors._global" variant="destructive">
        <AlertDescription>{{ errors._global }}</AlertDescription>
      </Alert>

      <div class="space-y-1.5">
        <Label for="nu-email">Email</Label>
        <Input
          id="nu-email"
          v-model="form.email"
          type="email"
          autocomplete="off"
          placeholder="usuario@ejemplo.com"
        />
        <p v-if="errors.email" class="text-xs text-destructive">{{ errors.email }}</p>
      </div>

      <div class="space-y-1.5">
        <Label for="nu-firstname">Nombre</Label>
        <Input
          id="nu-firstname"
          v-model="form.firstName"
          type="text"
          autocomplete="given-name"
        />
        <p v-if="errors.firstName" class="text-xs text-destructive">{{ errors.firstName }}</p>
      </div>

      <div class="space-y-1.5">
        <Label for="nu-lastname">Apellidos</Label>
        <Input
          id="nu-lastname"
          v-model="form.lastName"
          type="text"
          autocomplete="family-name"
        />
        <p v-if="errors.lastName" class="text-xs text-destructive">{{ errors.lastName }}</p>
      </div>

      <div class="space-y-1.5">
        <Label for="nu-phone">Teléfono (opcional)</Label>
        <Input
          id="nu-phone"
          v-model="form.phone"
          type="tel"
          autocomplete="tel"
          placeholder="+34 600 000 000"
        />
        <p v-if="errors.phone" class="text-xs text-destructive">{{ errors.phone }}</p>
      </div>

      <div class="space-y-1.5">
        <Label for="nu-role">Rol</Label>
        <select
          id="nu-role"
          v-model="form.role"
          class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <option value="USER">Usuario</option>
          <option value="ADMIN">Administrador</option>
        </select>
        <p v-if="errors.role" class="text-xs text-destructive">{{ errors.role }}</p>
      </div>

      <Button type="submit" class="w-full" :disabled="loading">
        <span v-if="loading">Creando…</span>
        <span v-else>Crear usuario y enviar credenciales</span>
      </Button>
    </form>
  </main>
</template>
