<!--
  The app's mark beside its name: the icon's cat on a tile in the card's colour, so it changes with the page.
  Where the app can't do that (the home screen, the browser tab) the tile is cream: public/icon.svg.
-->
<span class="mark" aria-hidden="true"><img src="/cat.svg" alt="" width="40" height="40" /></span>

<style>
  .mark {
    display: block; flex: none; overflow: hidden; border-radius: min(23%, var(--r)); transition: background-color 0.45s;
    background: linear-gradient(150deg, rgb(255 255 255 / 0.42), rgb(255 255 255 / 0.1) 55%, rgb(0 0 0 / 0.07)) var(--c);
  }
  img { display: block; width: 100%; height: 100%; }
</style>
