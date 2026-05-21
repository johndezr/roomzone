<script setup lang="ts">
import { Card, CardContent, CardHeader, CardTitle } from '~/components/ui/card';

const auth = useAuth();
</script>

<template>
  <main class="mx-auto max-w-2xl px-4 py-6">
    <div v-if="auth.user.value" class="space-y-4">
      <h1 class="text-2xl font-semibold tracking-tight">
        Bienvenido, {{ auth.user.value.firstName }}
      </h1>

      <Card>
        <CardHeader>
          <CardTitle>Sistema operativo</CardTitle>
        </CardHeader>
        <CardContent>
          <div class="text-sm text-muted-foreground space-y-1">
            <p>Email: <span class="font-mono">{{ auth.user.value.email }}</span></p>
            <p>Rol: <span class="font-mono">{{ auth.user.value.role }}</span></p>
          </div>
          <p class="mt-4 text-xs text-muted-foreground">
            La vista de reservas llega en la feature 05. El botón de cerrar sesión
            se movió a la página de perfil (avatar arriba a la derecha).
          </p>
        </CardContent>
      </Card>
    </div>
  </main>
</template>
