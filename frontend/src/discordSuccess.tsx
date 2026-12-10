import { useEffect } from "react";

function DiscordSuccess() {
    useEffect(() => {
        if (window.opener) {
            window.opener.postMessage(
                {
                    type: "DISCORD_AUTH_SUCCESS"
                },
                window.location.origin
            );

            window.close();
        }
    }, []);

    return (
        <div>
            Discord connected successfully!
            Closing window...
        </div>
    );
}

export default DiscordSuccess;