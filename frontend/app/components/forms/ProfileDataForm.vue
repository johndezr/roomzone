<script setup lang="ts">
import { ref, reactive } from 'vue';
import * as z from 'zod';
import { Input } from '~/components/ui/input';
import { Label } from '~/components/ui/label';
import { Button } from '~/components/ui/button';
import { Alert, AlertDescription } from '~/components/ui/alert';

const props = defineProps<{
  email: string;
  initialFirstName: string;
  initialLastName: string;
  initialPhone: string | null;
  loading?: boolean;
  error?: string | null;
}>();

const emit = defineEmits<{
  submit: [payload: { firstName: string; lastName: string; phone: string | null }];
}>();

const schema = z.object({
  firstName: z.string().min(1, { message: 'El nombre es obligatorio.' }).max(100),
  lastName: z.string().min(1, { message: 'Los apellidos son obligatorios.' }).max(100),
  phone: z.string().max(30).optional(),
});

// El form se inicializa una vez desde los props. Para forzar re-init tras un
// cambio externo del user, el padre debe re-montar el component con `:key`.
// (Evitamos watch sobre los props para no pisar ediciones en curso.)
const firstName = ref(props.initialFirstName);
const lastName = ref(props.initialLastName);
const phone = ref(props.initialPhone ?? '');
const errors = reactive<{ firstName?: string; lastName?: string; phone?: string }>({});

function onSubmit() {
  errors.firstName = undefined;
  errors.lastName = undefined;
  errors.phone = undefined;

  const result = schema.safeParse({
    firstName: firstName.value.trim(),
    lastName: lastName.value.trim(),
    phone: phone.value.trim() || undefined,
  });

  if (!result.success) {
    for (const issue of result.error.issues) {
      const field = issue.path[0] as 'firstName' | 'lastName' | 'phone';
      if (field && !errors[field]) errors[field] = issue.message;
    }
    return;
  }

  emit('submit', {
    firstName: result.data.firstName,
    lastName: result.data.lastName,
    phone: result.data.phone ?? null,
  });
}
</script>

<template>
  <form class="space-y-4" novalidate @submit.prevent="onSubmit">
    <Alert v-if="error" variant="destructive">
      <AlertDescription>{{ error }}</AlertDescription>
    </Alert>

    <div class="space-y-1.5">
      <Label for="profile-email">Email</Label>
      <Input id="profile-email" type="email" :value="email" disabled />
      <p class="text-xs text-muted-foreground">
        Contacta con el administrador para cambiar tu email.
      </p>
    </div>

    <div class="space-y-1.5">
      <Label for="profile-firstname">Nombre</Label>
      <Input
        id="profile-firstname"
        type="text"
        autocomplete="given-name"
        v-model="firstName"
      />
      <p v-if="errors.firstName" class="text-xs text-destructive">{{ errors.firstName }}</p>
    </div>

    <div class="space-y-1.5">
      <Label for="profile-lastname">Apellidos</Label>
      <Input
        id="profile-lastname"
        type="text"
        autocomplete="family-name"
        v-model="lastName"
      />
      <p v-if="errors.lastName" class="text-xs text-destructive">{{ errors.lastName }}</p>
    </div>

    <div class="space-y-1.5">
      <Label for="profile-phone">Teléfono (opcional)</Label>
      <Input
        id="profile-phone"
        type="tel"
        autocomplete="tel"
        placeholder="+34 600 000 000"
        v-model="phone"
      />
      <p v-if="errors.phone" class="text-xs text-destructive">{{ errors.phone }}</p>
    </div>

    <Button type="submit" :disabled="loading">
      <span v-if="loading">Guardando…</span>
      <span v-else>Guardar cambios</span>
    </Button>
  </form>
</template>
