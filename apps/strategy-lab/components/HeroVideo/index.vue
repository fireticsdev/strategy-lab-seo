<template>
  <div
    ref="rootRef"
    :class="$style.root"
    aria-hidden="true"
  >
    <!-- The stage is the square of the video; its light spills out of the frame: a gold halo reaching under the
         heading, slow rays, a flare across the chip and sparks drifting up. One colour, gold, as everywhere on the
         site. The root around the stage is where the page may clip that light (the screen edges on one column). -->
    <div :class="$style.stage">
      <i :class="$style.halo"></i>
      <i :class="$style.rays"></i>
      <i :class="$style.flare"></i>
      <div :class="$style.frame">
        <!-- The poster is an image under the video, not its poster attribute, so phones get the 720 px file. The video
           has no poster: it stays transparent until its first frame, the same picture, covers the image. -->
        <img
          :class="$style.poster"
          :src="POSTER"
          :srcset="POSTER_SRCSET"
          :sizes="POSTER_SIZES"
          alt=""
          width="1080"
          height="1080"
          fetchpriority="high"
        />
        <video
          ref="videoRef"
          :class="$style.video"
          muted
          loop
          playsinline
          disablePictureInPicture
          preload="none"
          data-testid="hero-video"
        >
          <source
            :src="`${MEDIA}/hero-720.webm`"
            type="video/webm"
            media="(max-width: 1024px)"
          />
          <source
            :src="`${MEDIA}/hero-720.mp4`"
            type="video/mp4"
            media="(max-width: 1024px)"
          />
          <source
            :src="`${MEDIA}/hero.webm`"
            type="video/webm"
          />
          <source
            :src="`${MEDIA}/hero.mp4`"
            type="video/mp4"
          />
        </video>
      </div>
      <span :class="$style.sparks">
        <i
          v-for="spark in SPARKS"
          :key="spark.id"
          :style="spark.style"
        ></i>
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
  // Decorative loop of the home hero: a golden AI chip on a circuit board with a die, casino chips and coins
  // around it, rendered frame by frame in three.js (10 s, seamless), with its gold light spilling over the hero in
  // CSS. It plays only while on screen and stays on its poster for visitors who ask for reduced motion or save data.
  // The poster is the largest paint of the home page, so it is preloaded first; the video itself waits until the
  // page has loaded and the browser is idle, and never competes with the page for the network.
  const MEDIA = '/media'
  const POSTER = `${MEDIA}/hero-poster.webp`
  const POSTER_SRCSET = `${MEDIA}/hero-poster-720.webp 720w, ${POSTER} 1080w`
  /** Up to 520 px wide: next to the text on desktop, the column under it (the page less its gutters) on phones. */
  const POSTER_SIZES = '(max-width: 1024px) min(calc(100vw - 32px), 520px), 520px'
  const SPARK_COUNT = 22
  /** Longest wait for an idle moment after the page load before the video starts anyway. */
  const IDLE_TIMEOUT_MS = 2000

  useHead({
    link: [
      {
        as: 'image',
        fetchpriority: 'high',
        imagesizes: POSTER_SIZES,
        imagesrcset: POSTER_SRCSET,
        rel: 'preload',
        type: 'image/webp',
      },
    ],
  })

  /**
   * Sparks drifting up through the light, the same on the server and in the browser: the place, size, speed and
   * delay of each one come from its index (golden-ratio steps), not from Math.random.
   */
  const SPARKS = Array.from({ length: SPARK_COUNT }, (_, id) => {
    const step = (id * 0.618_034) % 1
    const wave = (id * 0.414_214) % 1
    return {
      id,
      style: {
        '--size': `${2 + Math.round(wave * 3)}px`,
        animationDelay: `${-(step * 9).toFixed(2)}s`,
        animationDuration: `${(6 + wave * 6).toFixed(2)}s`,
        left: `${(-70 + step * 160).toFixed(1)}%`,
        top: `${(30 + wave * 65).toFixed(1)}%`,
      },
    }
  })

  const rootRef = ref<HTMLElement>()
  const videoRef = ref<HTMLVideoElement>()
  let observer: IntersectionObserver | undefined

  async function play(): Promise<void> {
    try {
      await videoRef.value?.play()
    } catch {
      // Autoplay refused (power saving, data saver): the poster stays.
    }
  }

  let cancelIdle: (() => void) | undefined
  let removeLoad: (() => void) | undefined

  /** Runs `callback` once the page has loaded and the main thread is free. */
  function afterLoad(callback: () => void): void {
    const idle = (): void => {
      // Safari has no requestIdleCallback: a plain timeout there.
      if ('requestIdleCallback' in window) {
        const id = window.requestIdleCallback(callback, { timeout: IDLE_TIMEOUT_MS })
        cancelIdle = () => window.cancelIdleCallback(id)
      } else {
        const id = setTimeout(callback, IDLE_TIMEOUT_MS)
        cancelIdle = () => clearTimeout(id)
      }
    }
    if (document.readyState === 'complete') {
      idle()
    } else {
      window.addEventListener('load', idle, { once: true })
      removeLoad = () => window.removeEventListener('load', idle)
    }
  }

  function start(): void {
    if (!rootRef.value) {
      return
    }
    observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) {
        play()
      } else {
        videoRef.value?.pause()
      }
    })
    observer.observe(rootRef.value)
  }

  onMounted(() => {
    const connection = (navigator as { connection?: { saveData?: boolean } }).connection
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || connection?.saveData) {
      return
    }
    afterLoad(start)
  })

  onBeforeUnmount(() => {
    removeLoad?.()
    cancelIdle?.()
    observer?.disconnect()
  })
</script>

<style module>
  /* The root holds the stage; the page places it and may clip the light there. */
  .root {
    position: relative;
    width: 100%;
    pointer-events: none;
  }

  /* The square of the video, at most 520 px and centred in the root. The frame fades into the page on every side;
     the light around it is not clipped here. */
  .stage {
    position: relative;
    width: min(100%, 520px);
    margin-inline: auto;
    aspect-ratio: 1;
    isolation: isolate;
  }

  .frame {
    position: relative;
    z-index: 2;
    width: 100%;
    height: 100%;
    mask-image: radial-gradient(closest-side, #000000 72%, transparent 100%);
  }

  .poster {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .video {
    position: relative;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  /* A wide gold halo: centred on the chip, it reaches left under the heading and the lead. */
  .halo {
    position: absolute;
    z-index: 0;
    inset: -40% -30% -40% -120%;
    background:
      radial-gradient(ellipse 30% 34% at 70% 50%, rgba(255, 196, 72, 0.34), transparent 70%),
      radial-gradient(ellipse 58% 46% at 62% 52%, rgba(255, 176, 40, 0.16), transparent 72%);
    filter: blur(12px);
    animation: breathe 10s ease-in-out infinite;
  }

  /* Thin rays turning slowly around the chip, fading out before the edge. */
  .rays {
    position: absolute;
    z-index: 1;
    inset: -45%;
    background: repeating-conic-gradient(
      from 0deg at 50% 50%,
      rgba(255, 206, 110, 0.13) 0deg 1.6deg,
      transparent 1.6deg 11deg
    );
    mask-image: radial-gradient(closest-side, #000000 18%, rgba(0, 0, 0, 0.5) 42%, transparent 72%);
    mix-blend-mode: screen;
    animation: spin 90s linear infinite;
  }

  /* An anamorphic flare across the chip, stretching under the text. */
  .flare {
    position: absolute;
    z-index: 3;
    top: 61%;
    right: -12%;
    left: -95%;
    height: 2px;
    background: linear-gradient(
      90deg,
      transparent,
      rgba(255, 200, 96, 0.2) 35%,
      rgba(255, 226, 160, 0.85) 72%,
      rgba(255, 200, 96, 0.25) 88%,
      transparent
    );
    box-shadow: 0 0 22px 5px rgba(255, 176, 40, 0.22);
    mix-blend-mode: screen;
    animation: flare 10s ease-in-out infinite;
  }

  .sparks {
    position: absolute;
    z-index: 3;
    inset: 0;

    i {
      position: absolute;
      width: var(--size, 3px);
      height: var(--size, 3px);
      border-radius: 999px;
      background: #ffd36b;
      box-shadow: 0 0 10px 2px rgba(255, 190, 60, 0.75);
      opacity: 0;
      animation: drift linear infinite;
    }
  }

  @keyframes breathe {
    50% {
      opacity: 0.72;
      transform: scale(0.96);
    }
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  @keyframes flare {
    0%,
    100% {
      opacity: 0.55;
      transform: scaleX(0.9);
    }

    50% {
      opacity: 1;
      transform: scaleX(1);
    }
  }

  @keyframes drift {
    0% {
      opacity: 0;
      transform: translateY(0) scale(0.6);
    }

    15% {
      opacity: 0.95;
    }

    80% {
      opacity: 0.5;
    }

    100% {
      opacity: 0;
      transform: translateY(-160px) scale(1);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .halo,
    .rays,
    .flare,
    .sparks i {
      animation: none;
    }

    .sparks {
      display: none;
    }
  }
</style>
