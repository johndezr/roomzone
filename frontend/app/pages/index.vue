<script setup lang="ts">
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { Button } from '~/components/ui/button';
import { CheckCircle2, AlertCircle, Loader2 } from 'lucide-vue-next';

const config = useRuntimeConfig();

const { data, pending, error, refresh } = await useFetch<{ status: string }>(
  `${config.public.apiBaseUrl}/health`,
  { key: 'health' },
);
</script>

<template>
  <main class="min-h-dvh flex items-center justify-center px-4 py-12">
    <div class="w-full max-w-md space-y-6">
      <header class="text-center space-y-1">
        <h1 class="text-2xl font-semibold tracking-tight">Roomzone</h1>
        <p class="text-sm text-muted-foreground">Reserva la sala del coworking</p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Sistema operativo</CardTitle>
          <CardDescription>Healthcheck del backend</CardDescription>
        </CardHeader>
        <CardContent>
          <div class="flex items-center gap-3">
            <Loader2 v-if="pending" class="size-5 animate-spin text-muted-foreground" />
            <AlertCircle v-else-if="error" class="size-5 text-destructive" />
            <CheckCircle2 v-else class="size-5 text-success" />

            <div class="flex-1 font-mono text-sm">
              <span v-if="pending" class="text-muted-foreground">Comprobando…</span>
              <span v-else-if="error" class="text-destructive">Sin conexión con el backend.</span>
              <span v-else>backend status: <strong>{{ data?.status }}</strong></span>
            </div>

            <Button variant="outline" size="sm" :disabled="pending" @click="refresh()">
              Reintentar
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  </main>
</template>
