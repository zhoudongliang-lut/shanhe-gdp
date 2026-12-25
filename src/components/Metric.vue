<script setup lang="ts">
import { k } from "../model";
</script>
<template>
  <div class="segment">
    <button :class="{ active: k === 1 }" @click="k = 1">人均 GDP</button
    ><button :class="{ active: k === 0 }" @click="k = 0">GDP 总量</button>
  </div>
</template>
