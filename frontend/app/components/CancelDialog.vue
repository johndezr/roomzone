<script setup lang="ts">
import {
  DialogRoot,
  DialogPortal,
  DialogOverlay,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from 'reka-ui';
import { Button } from '~/components/ui/button';

defineProps<{
  open: boolean;
  /** Día y hora de la reserva, p.ej. "martes 19 mayo, 10:00 – 11:00". */
  bookingLabel: string;
  loading?: boolean;
}>();

const emit = defineEmits<{
  'update:open': [boolean];
  confirm: [];
}>();

function close() {
  emit('update:open', false);
}
</script>

<template>
  <DialogRoot :open="open" @update:open="emit('update:open', $event)">
    <DialogPortal>
      <DialogOverlay
        class="fixed inset-0 z-40 bg-black/45 data-[state=open]:animate-in data-[state=open]:fade-in"
      />
      <DialogContent
        class="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-background p-6 shadow-xl focus:outline-none data-[state=open]:animate-in data-[state=open]:fade-in"
      >
        <DialogTitle class="text-lg font-semibold tracking-tight">
          ¿Cancelar reserva?
        </DialogTitle>
        <DialogDescription class="mt-1.5 text-sm text-muted-foreground">
          Cancelarás la reserva del
          <span class="font-medium text-foreground">{{ bookingLabel }}</span>.
          Liberarás el slot y se restablecerá tu cooldown.
        </DialogDescription>

        <div class="mt-6 grid grid-cols-2 gap-2">
          <Button variant="outline" :disabled="loading" @click="close">
            Volver
          </Button>
          <Button
            variant="destructive"
            :disabled="loading"
            @click="emit('confirm')"
          >
            {{ loading ? 'Cancelando…' : 'Cancelar reserva' }}
          </Button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
