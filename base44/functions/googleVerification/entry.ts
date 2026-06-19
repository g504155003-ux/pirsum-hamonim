Deno.serve(async (req) => {
    return new Response("google-site-verification: google3d777dbb83689692.html", {
        status: 200,
        headers: {
            "Content-Type": "text/html",
        },
    });
});