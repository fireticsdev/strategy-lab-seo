import { defineBrickflowUi, UI_STYLE } from '@brickflow/ui/tailwind'

export default defineBrickflowUi({
  uiConfig: {
    button: {
      colorClasses: {
        alt: {
          ghost: UI_STYLE.color.alt.ghost,
          outline: UI_STYLE.color.alt.outline,
          soft: UI_STYLE.color.alt.soft,
          solid: UI_STYLE.color.alt.solid,
        },
        info: {
          ghost: UI_STYLE.color.info.ghost,
          outline: UI_STYLE.color.info.outline,
          soft: UI_STYLE.color.info.soft,
          solid: UI_STYLE.color.info.solid,
        },
        main: {
          ghost: UI_STYLE.color.main.ghost,
          outline: UI_STYLE.color.main.outline,
          soft: UI_STYLE.color.main.soft,
          solid: UI_STYLE.color.main.solid,
        },
        plain: {
          ghost: UI_STYLE.color.plain.ghost,
          outline: UI_STYLE.color.plain.outline,
          soft: UI_STYLE.color.plain.soft,
          solid: UI_STYLE.color.plain.solid,
        },
      },
      colorDefault: 'main',
      loadingIconName: 'spinner',
      loadingIconTransition: 'fade',
      sizeClasses: {
        lg: UI_STYLE.size.lg,
        md: UI_STYLE.size.md,
        sm: UI_STYLE.size.sm,
      },
      sizeDefault: 'md',
      sizeIconClasses: {
        lg: UI_STYLE.size.lgIcon,
        md: UI_STYLE.size.mdIcon,
        sm: UI_STYLE.size.smIcon,
      },
      variantDefault: 'solid',
    },
    dialog: {
      elasticHeight: true,
      loadingDelay: 2000,
      loadingIconName: 'spinner',
      loadingIconTransition: 'fade',
      placement: { dk: 'center', lp: 'center', mb: 'bottom', ms: 'bottom', tb: 'center' },
    },
    input: {
      hidePasswordIconName: 'eye',
      searchClearIconName: 'clear',
      showPasswordIconName: 'closed-eye',
      sizeClasses: {
        lg: {
          description: UI_STYLE.size.lg.description,
          field: UI_STYLE.size.lg.field,
          fieldWrap: UI_STYLE.size.lg.fieldWrap,
          icon: UI_STYLE.size.lg.icon,
          label: UI_STYLE.size.lg.label,
        },
        md: {
          description: UI_STYLE.size.md.description,
          field: UI_STYLE.size.md.field,
          fieldWrap: UI_STYLE.size.md.fieldWrap,
          icon: UI_STYLE.size.md.icon,
          label: UI_STYLE.size.md.label,
        },
        sm: {
          description: UI_STYLE.size.sm.description,
          field: UI_STYLE.size.sm.field,
          fieldWrap: UI_STYLE.size.sm.fieldWrap,
          icon: UI_STYLE.size.sm.icon,
          label: UI_STYLE.size.sm.label,
        },
      },
      sizeDefault: 'md',
      variantClasses: {
        danger: {
          description: UI_STYLE.variant.danger.description,
          field: UI_STYLE.variant.danger.field,
          fieldWrap: UI_STYLE.variant.danger.fieldWrap,
          icon: UI_STYLE.variant.danger.icon,
          label: UI_STYLE.variant.danger.label,
        },
        dark: {
          description: UI_STYLE.variant.dark.description,
          field: UI_STYLE.variant.dark.field,
          fieldWrap: UI_STYLE.variant.dark.fieldWrap,
          icon: UI_STYLE.variant.dark.icon,
          label: UI_STYLE.variant.dark.label,
        },
        filling: {
          description: UI_STYLE.variant.filling.description,
          field: UI_STYLE.variant.filling.field,
          fieldWrap: UI_STYLE.variant.filling.fieldWrap,
          icon: UI_STYLE.variant.filling.icon,
          label: UI_STYLE.variant.filling.label,
        },
        solid: {
          description: UI_STYLE.variant.solid.description,
          field: UI_STYLE.variant.solid.field,
          fieldWrap: UI_STYLE.variant.solid.fieldWrap,
          icon: UI_STYLE.variant.solid.icon,
          label: UI_STYLE.variant.solid.label,
        },
        success: {
          description: UI_STYLE.variant.success.description,
          field: UI_STYLE.variant.success.field,
          fieldWrap: UI_STYLE.variant.success.fieldWrap,
          icon: UI_STYLE.variant.success.icon,
          label: UI_STYLE.variant.success.label,
        },
        text: {
          description: UI_STYLE.variant.text.description,
          field: UI_STYLE.variant.text.field,
          fieldWrap: UI_STYLE.variant.text.fieldWrap,
          icon: UI_STYLE.variant.text.icon,
          label: UI_STYLE.variant.text.label,
        },
      },
      variantDefault: 'solid',
    },
  },
  uiStyles: {
    button: {
      animationTap: 'global-tap-animation',
      base: 'relative isolate flex min-w-fit cursor-pointer items-center justify-center overflow-hidden font-sans font-bold whitespace-nowrap uppercase transition duration-150 ease-out select-none focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-105',
      color: {
        alt: {
          ghost: 'text-win-550 hover:bg-win-150 disabled:text-plain-650',
          outline:
            'border border-win-550 text-win-550 hover:bg-win-50 disabled:border-plain-500 disabled:text-plain-650',
          soft: 'bg-win-50 text-win-550 hover:bg-win-150 disabled:bg-plain-500 disabled:text-plain-650',
          solid: 'bg-win-550 text-plain-250 hover:bg-win-450 disabled:bg-plain-500 disabled:text-plain-650',
        },
        info: {
          ghost: 'text-plain-950 hover:bg-info-50 disabled:text-plain-650',
          outline:
            'border border-info-300 text-plain-925 hover:bg-violet-100 disabled:border-plain-500 disabled:text-plain-650',
          soft: 'bg-info-100 text-plain-925 hover:bg-info-200 disabled:bg-plain-500 disabled:text-plain-650',
          solid: 'bg-info-100 text-plain-925 hover:bg-info-200 disabled:bg-plain-500 disabled:text-plain-650',
        },
        main: {
          ghost: 'text-main-500 hover:bg-main-100 disabled:text-plain-650',
          outline:
            'border border-main-500 text-plain-925 hover:bg-main-100 disabled:border-plain-500  disabled:text-plain-650',
          soft: 'bg-main-50 text-main-500 hover:bg-main-100 disabled:bg-plain-500 disabled:text-plain-650',
          solid: 'bg-main-500 text-plain-250 hover:bg-main-400 disabled:bg-plain-500 disabled:text-plain-650',
        },
        plain: {
          ghost: 'text-plain-925 hover:bg-plain-750/30 disabled:text-plain-650',
          outline:
            'border border-plain-750 text-plain-925 hover:bg-plain-750/30 disabled:border-plain-500 disabled:text-plain-650',
          soft: 'bg-plain-750/30 text-plain-925 hover:bg-plain-750/5 disabled:bg-plain-500  disabled:text-plain-650',
          solid: 'bg-plain-500 text-plain-925 hover:bg-plain-550 disabled:bg-plain-500 disabled:text-plain-650',
        },
      },
      size: {
        lg: 'min-h-14 gap-2 rounded-lg px-6 text-title-md',
        lgIcon: 'text-title-xl',
        md: 'min-h-12 gap-2 rounded-lg px-4 text-title-xs',
        mdIcon: 'text-title-xl',
        sm: 'min-h-9 gap-2 rounded-md px-4 text-title-2xs',
        smIcon: 'text-title-lg',
      },
      slot: {
        label: 'relative z-10 min-w-5 truncate',
        leading: 'relative z-10 shrink-0 leading-0',
        trailing: 'relative z-10 shrink-0 leading-0',
      },
      state: {
        block: 'w-full',
        disabled: 'pointer-events-none',
        loading: 'animate-spin',
        square: 'aspect-square px-0',
      },
    },
    dialog: {
      animation: {
        backdropEnterActive: 'transition-opacity duration-250 ease-out',
        backdropHidden: 'opacity-0',
        backdropLeaveActive: 'transition-opacity duration-250 ease-in',
        bottomPanelHidden: 'translate-y-full scale-95 opacity-70',
        panelEnterActive: 'transition-all duration-250 ease-out',
        panelHidden: 'scale-95 opacity-0',
        panelLeaveActive: 'transition-all duration-250 ease-in',
        settleBackdrop: 'transition-opacity duration-300 ease-out',
        settleElasticHeight: 'after:transition-all after:duration-300 after:ease-out',
        settlePanel: 'transition-transform duration-300 ease-out',
      },
      backdrop: 'absolute inset-0 touch-none bg-black/60',
      content: 'pointer-events-auto min-h-0 flex-1',
      dragHandle:
        'pointer-events-auto absolute inset-x-0 top-0 z-10 grid h-7 cursor-grab touch-none place-items-center active:cursor-grabbing',
      dragHandleIndicator: 'h-1 w-9 rounded-full bg-plain-500',
      elasticHeightStretch: 'after:block after:h-(--dialog-elastic-height) after:shrink-0',
      layer: 'fixed inset-0 grid',
      layerPlacementClasses: {
        bottom: 'items-end pt-16',
        center: 'place-items-center p-6',
        fullscreen: 'items-stretch p-0',
      },
      loader: 'pointer-events-none absolute inset-0 grid place-items-center',
      loadingIcon: 'size-8 animate-spin text-plain-950',
      panel: 'pointer-events-none relative flex max-h-full w-full flex-col items-center overflow-hidden',
      panelPlacementClasses: {
        bottom: 'origin-bottom',
        center: '',
        fullscreen: 'h-full',
      },
    },
    input: {
      align: {
        center: 'text-center',
        right: 'text-right',
      },
      base: 'relative flex w-full min-w-0 flex-col gap-1.5 text-body-xs text-plain-950',
      description: 'pl-px',
      field:
        'min-w-0 flex-1 bg-transparent tabular-nums caret-main-500 outline-none placeholder:text-plain-750 disabled:cursor-not-allowed disabled:text-plain-925',
      fieldWrap:
        'relative flex min-w-0 cursor-text items-center gap-2 border transition-colors duration-300 ease-in-out has-disabled:cursor-not-allowed has-disabled:border-plain-300 has-disabled:bg-plain-300 has-disabled:hover:border-plain-300 has-disabled:hover:bg-plain-300 aria-invalid:border-danger-250 aria-invalid:bg-danger-100 aria-invalid:hover:border-danger-250 aria-invalid:hover:bg-danger-100',
      label: 'w-fit pl-px',
      size: {
        lg: {
          description: '',
          field: '',
          fieldWrap: 'min-h-14 rounded-xl px-4 text-body-strong-md',
          icon: '*:size-6',
          label: 'text-body-sm',
        },
        md: {
          description: '',
          field: '',
          fieldWrap: 'min-h-12 rounded-xl px-4 text-body-strong-sm',
          icon: '*:size-6',
          label: 'text-body-sm',
        },
        sm: {
          description: '',
          field: '',
          fieldWrap: 'min-h-9 rounded-lg px-4 text-body-strong-xs',
          icon: '*:size-5',
          label: 'text-body-sm',
        },
      },
      slot: {
        hasAction: 'cursor-pointer transition-colors duration-300 ease-in-out hover:text-plain-925',
        leading: 'inline-flex shrink-0 items-center justify-center',
        trailing: 'inline-flex shrink-0 items-center justify-center gap-1.5',
      },
      state: {
        autoWidth: 'w-fit',
        autoWidthField: 'flex-none',
        disabled: 'cursor-not-allowed',
        errorDescription: 'text-danger-650',
        readonly: '',
      },
      variant: {
        danger: {
          description: 'text-danger-650',
          field: '',
          fieldWrap: 'border-danger-250 bg-danger-100',
          icon: 'text-plain-750',
          label: '',
        },
        dark: {
          description: 'text-plain-750',
          field: '',
          fieldWrap:
            'border-plain-500 bg-plain-200 hover:border-plain-450 hover:bg-plain-500 has-read-only:hover:border-plain-500 has-read-only:hover:bg-plain-200',
          icon: 'text-plain-750',
          label: '',
        },
        filling: {
          description: 'text-plain-750',
          field: '',
          fieldWrap:
            'border-plain-500 bg-plain-350 focus-within:border-plain-450 focus-within:bg-plain-500 hover:border-plain-450 hover:bg-plain-500 has-read-only:hover:border-plain-500 has-read-only:hover:bg-plain-350',
          icon: 'text-plain-750',
          label: '',
        },
        solid: {
          description: 'text-plain-750',
          field: '',
          fieldWrap:
            'border-plain-500 bg-plain-350 hover:border-plain-450 hover:bg-plain-500 has-read-only:hover:border-plain-500 has-read-only:hover:bg-plain-350',
          icon: 'text-plain-750',
          label: '',
        },
        success: {
          description: 'text-win-550',
          field: '',
          fieldWrap: 'border-win-250 bg-plain-350',
          icon: 'text-plain-750',
          label: '',
        },
        text: {
          description: 'text-plain-750',
          field: '',
          fieldWrap: 'border-transparent bg-transparent',
          icon: 'text-plain-750',
          label: '',
        },
      },
    },
  },
})
