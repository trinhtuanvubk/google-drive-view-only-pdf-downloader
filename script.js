(async () => {
    try {
        console.log("=== START ===");

        let trustedURL;
        if (window.trustedTypes && trustedTypes.createPolicy) {
            const policy = trustedTypes.createPolicy("myPolicy", {
                createScriptURL: (input) => input,
            });
            trustedURL = policy.createScriptURL(
                "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"
            );
        } else {
            trustedURL =
                "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
        }

        const loadScript = (src) =>
            new Promise((resolve, reject) => {
                if (window.jspdf) return resolve();

                const s = document.createElement("script");
                s.onload = () => {
                    console.log("jsPDF loaded");
                    resolve();
                };
                s.onerror = reject;
                s.src = src;
                document.body.appendChild(s);
            });

        await loadScript(trustedURL);

        const { jsPDF } = window.jspdf;

        const imgs = Array.from(document.getElementsByTagName("img"))
            .filter((img) => /^blob:/.test(img.src));

        console.log("Found imgs:", imgs.length);

        if (!imgs.length) {
            console.log("No images found.");
            return;
        }

        const getPageConfig = (w, h) => ({
            orientation: w >= h ? "landscape" : "portrait",
            format: [w, h],
        });

        let pdf;

        for (let i = 0; i < imgs.length; i++) {
            const img = imgs[i];

            console.log(
                `Image ${i + 1}/${imgs.length}`,
                "complete=", img.complete,
                "natural=", img.naturalWidth, img.naturalHeight
            );

            try {
                if (!img.complete || img.naturalWidth === 0) {
                    console.log("Waiting image load...");
                    await new Promise((resolve, reject) => {
                        img.addEventListener("load", resolve, { once: true });
                        img.addEventListener(
                            "error",
                            () => reject(new Error("Image load failed")),
                            { once: true }
                        );
                    });
                }

                const w = img.naturalWidth || img.width;
                const h = img.naturalHeight || img.height;

                const canvas = document.createElement("canvas");
                canvas.width = w;
                canvas.height = h;

                const ctx = canvas.getContext("2d");
                ctx.drawImage(img, 0, 0, w, h);

                const imgData = canvas.toDataURL("image/jpeg", 0.92);

                if (!pdf) {
                    pdf = new jsPDF({
                        ...getPageConfig(w, h),
                        unit: "pt",
                        compress: true,
                    });
                } else {
                    pdf.addPage([w, h], w >= h ? "landscape" : "portrait");
                }

                pdf.addImage(imgData, "JPEG", 0, 0, w, h);

                console.log(
                    `Done image ${i + 1}, total pages = ${pdf.getNumberOfPages()}`
                );
            } catch (e) {
                console.error("ERROR at image", i + 1, e);
            }
        }

        console.log("==========");
        console.log("FINAL PAGES:", pdf.getNumberOfPages());
        console.log("Saving PDF...");
        pdf.save("download.pdf");
        console.log("DONE");

    } catch (e) {
        console.error("FATAL ERROR:", e);
    }
})();
