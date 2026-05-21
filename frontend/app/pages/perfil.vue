<script setup lang="ts">
import { ref, useTemplateRef } from 'vue';
import { LogOut } from 'lucide-vue-next';
import { toast } from 'vue-sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { Button } from '~/components/ui/button';
import ProfileDataForm from '~/components/forms/ProfileDataForm.vue';
import ChangePasswordForm from '~/components/forms/ChangePasswordForm.vue';
import { extractMessage } from '~/utils/api-error';

interface AuthUser {
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
}

const auth = useAuth();
const { request } = useApi();

const profileLoading = ref(false);
const profileError = ref<string | null>(null);
const passwordLoading = ref(false);
const passwordError = ref<string | null>(null);
const passwordFormRef = useTemplateRef<{ reset: () => void }>('passwordFormRef');

async function handleProfileSubmit(payload: {
  firstName: string;
  lastName: string;
  phone: string | null;
}) {
  profileLoading.value = true;
  profileError.value = null;
  try {
    const res = await request<{ user: AuthUser & { id: string; role: 'ADMIN' | 'USER'; passwordChangedAt: string | null } }>(
      '/me',
      { method: 'PATCH', body: payload },
    );
    auth.setUser(res.user);
    toast.success('Datos guardados correctamente.');
  } catch (err) {
    profileError.value = extractMessage(err, 'No se pudieron guardar los datos.');
  } finally {
    profileLoading.value = false;
  }
}

async function handlePasswordSubmit(payload: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}) {
  passwordLoading.value = true;
  passwordError.value = null;
  try {
    await request('/me/password', { method: 'POST', body: payload });
    toast.success('Contraseña actualizada.');
    passwordFormRef.value?.reset();
  } catch (err) {
    passwordError.value = extractMessage(err, 'No se pudo cambiar la contraseña.');
  } finally {
    passwordLoading.value = false;
  }
}

async function handleLogout() {
  await auth.logout();
}
</script>

<template>
  <main class="mx-auto max-w-2xl px-4 py-6">
    <h1 class="mb-6 text-2xl font-semibold tracking-tight">Perfil</h1>

    <div v-if="auth.user.value" class="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Datos personales</CardTitle>
        </CardHeader>
        <CardContent>
          <ProfileDataForm
            :email="auth.user.value.email"
            :initial-first-name="auth.user.value.firstName"
            :initial-last-name="auth.user.value.lastName"
            :initial-phone="auth.user.value.phone"
            :loading="profileLoading"
            :error="profileError"
            @submit="handleProfileSubmit"
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Seguridad</CardTitle>
          <CardDescription>Cambia tu contraseña periódicamente.</CardDescription>
        </CardHeader>
        <CardContent>
          <ChangePasswordForm
            ref="passwordFormRef"
            :loading="passwordLoading"
            :error="passwordError"
            @submit="handlePasswordSubmit"
          />
        </CardContent>
      </Card>

      <div class="flex justify-center pt-2">
        <Button
          variant="ghost"
          class="text-destructive hover:text-destructive hover:bg-destructive/10"
          @click="handleLogout"
        >
          <LogOut class="size-4" />
          Cerrar sesión
        </Button>
      </div>
    </div>
  </main>
</template>
