<script setup lang="ts">
import { ref } from 'vue';
import { ShieldAlert } from 'lucide-vue-next';
import { Alert, AlertDescription, AlertTitle } from '~/components/ui/alert';
import ChangePasswordInitialForm from '~/components/forms/ChangePasswordInitialForm.vue';
import { extractMessage } from '~/utils/api-error';

definePageMeta({ layout: false });

const auth = useAuth();
const { request } = useApi();
const loading = ref(false);
const error = ref<string | null>(null);

async function handleSubmit(payload: { newPassword: string; confirmPassword: string }) {
  loading.value = true;
  error.value = null;
  try {
    await request('/me/password/initial', {
      method: 'POST',
      body: payload,
    });
    // El backend rotó el JWT — refrescamos el user state.
    await auth.fetchMe();
    await navigateTo('/reservar');
  } catch (err) {
    error.value = extractMessage(err, 'No se pudo cambiar la contraseña. Inténtalo de nuevo.');
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <main class="min-h-dvh flex items-center justify-center px-4 py-12">
    <div class="w-full max-w-sm space-y-6">
      <header class="text-center space-y-1">
        <h1 class="text-2xl font-semibold tracking-tight">Roomzone</h1>
        <p class="text-sm text-muted-foreground">Cambiar contraseña</p>
      </header>

      <Alert>
        <ShieldAlert class="size-4" />
        <AlertTitle>Cambio de contraseña requerido</AlertTitle>
        <AlertDescription>
          Por seguridad, debes cambiar la contraseña que te enviamos por email antes de continuar.
        </AlertDescription>
      </Alert>

      <div class="rounded-lg border bg-card text-card-foreground shadow-sm p-6">
        <ChangePasswordInitialForm
          :loading="loading"
          :error="error"
          @submit="handleSubmit"
        />
      </div>
    </div>
  </main>
</template>
