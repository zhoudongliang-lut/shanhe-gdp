<script setup lang="ts">
import { ref, onUnmounted, watch } from "vue";
import { y, section, years } from "../model";
const speed = ref(1800),
  playing = ref(false);
let timer: number | undefined;
function stop() {
  clearInterval(timer);
  playing.value = false;
}
function play() {
  if (playing.value) return stop();
  if (y.value === 4) y.value = 0;
  playing.value = true;
  timer = window.setInterval(() => {
    y.value = Math.min(y.value + 1, 4);
    if (y.value === 4) stop();
  }, speed.value);
}
watch([speed, section], stop);
onUnmounted(stop);
</script>
<template>
  <div class="clock controls">
    <button class="solid" @click="play">
      {{ playing ? "Ⅱ 暂停" : "▶ 播放" }}</button
    ><input
      aria-label="时间轴"
      type="range"
      min="0"
      max="4"
      v-model.number="y"
      @input="stop"
    /><b>{{ years[y] }} 年</b
    ><select v-model="speed" aria-label="播放速度">
      <option :value="3000">慢速</option>
      <option :value="1800">常速</option>
      <option :value="900">快速</option>
    </select>
  </div>
</template>
