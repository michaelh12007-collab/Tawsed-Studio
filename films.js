// Film library for the 5 Dollar Films sphere.
// Each category becomes one film strip wrapped around the sphere.
//
// Film fields:
//   title        (required) shown on the frame and in the details panel
//   thumb        (optional) image path, e.g. 'images/my-film.jpg'
//   url          (optional) link to watch the film
//   description  (optional) a sentence or two about it
//
// Categories with no films show "Coming soon" frames.

export const filmCategories = [
    {
        name: 'Commercials',
        films: [
            { title: 'Film 1', thumb: 'images/film1.jpg' },
            { title: 'Film 2', thumb: 'images/film2.jpg' },
            { title: 'Film 3', thumb: 'images/film3.jpg' },
        ],
    },
    { name: 'Trailers', films: [] },
    { name: 'Music Videos', films: [] },
    { name: 'Animated Series', films: [] },
    { name: 'Animated Shorts', films: [] },
    { name: 'Live Series', films: [] },
    { name: 'Live Shorts', films: [] },
    { name: 'Tutorials', films: [] },
    { name: 'Skate Videos', films: [] },
];
