import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useAlmacenInterfaz = defineStore('interfaz', () => {
  const menuLateralColapsado = ref(false)
  const menuMovilAbierto = ref(false)

  function alternarMenuLateral() { menuLateralColapsado.value = !menuLateralColapsado.value }
  function abrirMenuMovil() { menuMovilAbierto.value = true }
  function cerrarMenuMovil() { menuMovilAbierto.value = false }
  function alternarMenuMovil() { menuMovilAbierto.value = !menuMovilAbierto.value }
  function restablecerInterfaz() {
    menuLateralColapsado.value = false
    menuMovilAbierto.value = false
  }

  return { menuLateralColapsado, menuMovilAbierto, alternarMenuLateral, abrirMenuMovil, cerrarMenuMovil, alternarMenuMovil, restablecerInterfaz }
})
