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
  submit: [payload: { currentPassword: string; newPassword: string; confirmPassword: string }];
}>();

const schema = z
  .object({
    currentPassword: z.string().min(1, { message: 'La contraseña actual es obligatoria.' }),
    newPassword: newPasswordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Las contraseñas no coinciden.',
    path: ['confirmPassword'],
  });

const currentPassword = ref('');
const newPassword = ref('');
const confirmPassword = ref('');
const errors = reactive<{
  currentPassword?: string;
  newPassword?: string;
  confirmPassword?: string;
}>({});

function reset() {
  currentPassword.value = '';
  newPassword.value = '';
  confirmPassword.value = '';
  errors.currentPassword = undefined;
  errors.newPassword = undefined;
  errors.confirmPassword = undefined;
}

function onSubmit() {
  errors.currentPassword = undefined;
  errors.newPassword = undefined;
  errors.confirmPassword = undefined;

  const result = schema.safeParse({
    currentPassword: currentPassword.value,
    newPassword: newPassword.value,
    confirmPassword: confirmPassword.value,
  });

  if (!result.success) {
    for (const issue of result.error.issues) {
      const field = issue.path[0] as keyof typeof errors;
      if (field && !errors[field]) errors[field] = issue.message;
    }
    return;
  }

  emit('submit', result.data);
}

defineExpose({ reset });
</script>

<template>
  <form class="space-y-4" novalidate @submit.prevent="onSubmit">
    <Alert v-if="error" variant="destructive">
      <AlertDescription>{{ error }}</AlertDescription>
    </Alert>

    <div class="space-y-1.5">
      <Label for="current-password">Contraseña actual</Label>
      <Input
        id="current-password"
        type="password"
        autocomplete="current-password"
        v-model="currentPassword"
      />
      <p v-if="errors.currentPassword" class="text-xs text-destructive">
        {{ errors.currentPassword }}
      </p>
    </div>

    <div class="space-y-1.5">
      <Label for="new-password-2">Nueva contraseña</Label>
      <Input
        id="new-password-2"
        type="password"
        autocomplete="new-password"
        v-model="newPassword"
      />
      <p v-if="errors.newPassword" class="text-xs text-destructive">{{ errors.newPassword }}</p>
      <p v-else class="text-xs text-muted-foreground">8+ caracteres, letra y número.</p>
    </div>

    <div class="space-y-1.5">
      <Label for="confirm-password-2">Confirmar nueva contraseña</Label>
      <Input
        id="confirm-password-2"
        type="password"
        autocomplete="new-password"
        v-model="confirmPassword"
      />
      <p v-if="errors.confirmPassword" class="text-xs text-destructive">
        {{ errors.confirmPassword }}
      </p>
    </div>

    <Button type="submit" :disabled="loading">
      <span v-if="loading">Cambiando…</span>
      <span v-else>Cambiar contraseña</span>
    </Button>
  </form>
</template>
