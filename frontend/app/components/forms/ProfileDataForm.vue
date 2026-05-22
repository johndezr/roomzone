<script setup lang="ts">
import { ref, reactive, computed } from 'vue';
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

// El botón solo se habilita si algún campo difiere de su valor inicial.
const isDirty = computed(
  () =>
    firstName.value.trim() !== props.initialFirstName.trim() ||
    lastName.value.trim() !== props.initialLastName.trim() ||
    phone.value.trim() !== (props.initialPhone ?? '').trim(),
);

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
      <Label>Email</Label>
      <p class="text-xs text-muted-foreground">
        El email no se puede cambiar. Contacta con el administrador si necesitas modificarlo.
      </p>
      <p class="text-sm font-medium">{{ email }}</p>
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

    <Button type="submit" :disabled="loading || !isDirty">
      <span v-if="loading">Guardando…</span>
      <span v-else>Guardar cambios</span>
    </Button>
  </form>
</template>
