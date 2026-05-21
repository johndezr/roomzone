<script setup lang="ts">
import { ref, reactive } from 'vue';
import * as z from 'zod';
import { Input } from '~/components/ui/input';
import { Label } from '~/components/ui/label';
import { Button } from '~/components/ui/button';
import { Alert, AlertDescription } from '~/components/ui/alert';

defineProps<{
  loading?: boolean;
  error?: string | null;
}>();

const emit = defineEmits<{
  submit: [credentials: { email: string; password: string }];
}>();

const schema = z.object({
  email: z.string().email({ message: 'Email no válido' }),
  password: z.string().min(1, { message: 'La contraseña es obligatoria' }),
});

const email = ref('');
const password = ref('');
const errors = reactive<{ email?: string; password?: string }>({});

function onSubmit() {
  errors.email = undefined;
  errors.password = undefined;

  const result = schema.safeParse({ email: email.value, password: password.value });
  if (!result.success) {
    for (const issue of result.error.issues) {
      const field = issue.path[0] as 'email' | 'password';
      if (field && !errors[field]) {
        errors[field] = issue.message;
      }
    }
    return;
  }

  emit('submit', result.data);
}
</script>

<template>
  <form class="space-y-4" novalidate @submit.prevent="onSubmit">
    <Alert v-if="error" variant="destructive">
      <AlertDescription>{{ error }}</AlertDescription>
    </Alert>

    <div class="space-y-1.5">
      <Label for="login-email">Email</Label>
      <Input
        id="login-email"
        type="email"
        autocomplete="email"
        placeholder="maria@coworking.com"
        v-model="email"
      />
      <p v-if="errors.email" class="text-xs text-destructive">{{ errors.email }}</p>
    </div>

    <div class="space-y-1.5">
      <Label for="login-password">Contraseña</Label>
      <Input
        id="login-password"
        type="password"
        autocomplete="current-password"
        v-model="password"
      />
      <p v-if="errors.password" class="text-xs text-destructive">{{ errors.password }}</p>
    </div>

    <Button type="submit" :disabled="loading" class="w-full">
      <span v-if="loading">Iniciando sesión…</span>
      <span v-else>Iniciar sesión</span>
    </Button>
  </form>
</template>
