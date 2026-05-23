<script setup lang="ts">
import { ref, computed } from 'vue';
import LoginForm from '~/components/forms/LoginForm.vue';
import { Alert, AlertDescription } from '~/components/ui/alert';
import { extractMessage } from '~/utils/api-error';

definePageMeta({ layout: false });

const auth = useAuth();
const route = useRoute();
const loading = ref(false);
const error = ref<string | null>(null);
const passwordChanged = computed(() => route.query.passwordChanged === '1');

async function handleLogin({ email, password }: { email: string; password: string }) {
  loading.value = true;
  error.value = null;
  try {
    await auth.login(email, password);
    await navigateTo('/reservar');
  } catch (err) {
    const code = (err as { data?: { code?: string } }).data?.code;
    if (code === 'ACCOUNT_DEACTIVATED') {
      error.value = 'Tu cuenta está desactivada. Contacta con el administrador.';
    } else {
      error.value = extractMessage(err, 'No se pudo iniciar sesión. Inténtalo de nuevo.');
    }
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
        <p class="text-sm text-muted-foreground">Reserva la sala del coworking</p>
      </header>

      <Alert v-if="passwordChanged">
        <AlertDescription>
          Contraseña actualizada. Inicia sesión con tu nueva contraseña.
        </AlertDescription>
      </Alert>

      <div class="rounded-lg border bg-card text-card-foreground shadow-sm p-6">
        <LoginForm :loading="loading" :error="error" @submit="handleLogin" />
      </div>

      <p class="text-center text-xs text-muted-foreground">
        ¿Sin acceso? Contacta con el administrador.
      </p>
    </div>
  </main>
</template>
