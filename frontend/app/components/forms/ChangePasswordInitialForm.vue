<script setup lang="ts">
import { ref, reactive } from 'vue';
import * as z from 'zod';
import { Input } from '~/components/ui/input';
import { Label } from '~/components/ui/label';
import { Button } from '~/components/ui/button';
import { Alert, AlertDescription } from '~/components/ui/alert';
import { newPasswordSchema } from '~/utils/password-schema';

defineProps<{
  loading?: boolean;
  error?: string | null;
}>();

const emit = defineEmits<{
  submit: [payload: { newPassword: string; confirmPassword: string }];
}>();

const schema = z
  .object({
    newPassword: newPasswordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Las contraseñas no coinciden.',
    path: ['confirmPassword'],
  });

const newPassword = ref('');
const confirmPassword = ref('');
const errors = reactive<{ newPassword?: string; confirmPassword?: string }>({});

function onSubmit() {
  errors.newPassword = undefined;
  errors.confirmPassword = undefined;

  const result = schema.safeParse({
    newPassword: newPassword.value,
    confirmPassword: confirmPassword.value,
  });

  if (!result.success) {
    for (const issue of result.error.issues) {
      const field = issue.path[0] as 'newPassword' | 'confirmPassword';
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
      <Label for="new-password">Nueva contraseña</Label>
      <Input
        id="new-password"
        type="password"
        autocomplete="new-password"
        placeholder="••••••••"
        v-model="newPassword"
      />
      <p v-if="errors.newPassword" class="text-xs text-destructive">{{ errors.newPassword }}</p>
      <p v-else class="text-xs text-muted-foreground">8+ caracteres, letra y número.</p>
    </div>

    <div class="space-y-1.5">
      <Label for="confirm-password">Confirmar nueva contraseña</Label>
      <Input
        id="confirm-password"
        type="password"
        autocomplete="new-password"
        placeholder="••••••••"
        v-model="confirmPassword"
      />
      <p v-if="errors.confirmPassword" class="text-xs text-destructive">
        {{ errors.confirmPassword }}
      </p>
    </div>

    <Button type="submit" :disabled="loading" class="w-full">
      <span v-if="loading">Cambiando contraseña…</span>
      <span v-else>Cambiar contraseña y continuar</span>
    </Button>
  </form>
</template>
