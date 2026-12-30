<!-- 知华科技（上海如静知华信息科技有限公司） · https://www.zhuatech.cn/ · 商业授权微信 zhuatech / zhuatech2 -->
<script setup>
defineProps({ gate: { type: String, required: true } });
</script>
<template>
  <svg
    viewBox="0 0 80 76"
    fill="none"
    stroke="currentColor"
    stroke-width="2.3"
    stroke-linejoin="round"
    stroke-linecap="round"
    aria-hidden="true"
  >
    <template v-if="gate === 'A' || gate === 'B'">
      <circle
        :cx="gate === 'A' ? 56 : 24"
        cy="18"
        r="8"
        fill="#f2b354"
        stroke="none"
      />
      <path d="M5 51 23 22 34 36 43 25 73 53" opacity=".44" />
      <path d="M9 62H71M19 62V38h42v24H51V43H29v19Z" fill="white" />
      <path
        v-if="gate === 'A'"
        d="M9 30Q22 32 40 15Q58 32 71 30L64 38H16Z"
        fill="#b3d6ec"
      />
      <path v-else d="M13 37V29H22V23H58V29H67V37Z" fill="#f9deb3" />
      <path d="M16 41H64M17 56h10m26 0h10M34 62l4-10m8 10-4-10" />
    </template>
    <template v-else>
      <g :transform="gate === 'C' ? '' : 'translate(80 0) scale(-1 1)'">
        <path d="M5 62 22 39 37 54 60 29 75 56M8 67H72" opacity=".42" />
        <path d="M4 29 76 8M29 18l20-6M39 19v10" />
        <rect x="21" y="29" width="36" height="30" rx="9" fill="white" />
        <path
          d="M21 47h36V38q0-9-9-9H30q-9 0-9 9Z"
          :fill="gate === 'C' ? '#bee6d9' : '#c4d9ff'"
        />
        <path d="M39 30v17M31 53h16M61 24l10-10m-9 0h9v9" />
      </g>
    </template>
  </svg>
</template>
