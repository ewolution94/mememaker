<!--
  The app's mark beside its name: the icon's cat on a tile in the card's colour, so it changes with the page.
  A thin line and a small shadow hold it apart where the page has that very colour.
  Where the app can't do that (the home screen, the browser tab) the tile is cream: public/icon.svg.
-->
<span class="mark" aria-hidden="true"><img src="/cat.svg" alt="" width="40" height="40" /></span>

<style>
  .mark {
    display: block; flex: none; overflow: hidden; border: 2px solid var(--line); border-radius: min(26%, var(--r)); box-shadow: 0 2px 5px rgb(0 0 0 / 0.22); transition: background-color 0.45s;
    background: linear-gradient(150deg, rgb(255 255 255 / 0.42), rgb(255 255 255 / 0.1) 55%, rgb(0 0 0 / 0.07)) var(--c);
  }
  img { display: block; width: 100%; height: 100%; }
</style>
