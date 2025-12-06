
const HOST = "http://127.0.0.1:5000/"

const REQUEST_BASE = {
    method: "POST",
    headers: {
        "Content-Type": "application/json"
    },
};

let valid_session = false;

function set_cookie(key, value) {
    const date = new Date();
    date.setTime(date.getTime() + 24 * 60 * 60 * 1000);
    document.cookie = `${key}=${value}; expires=${date.toUTCString()}`
}

function get_cookies() {
    const cookies = {};
    const all_cookies = document.cookie.split('; ');

    let count = 0;
    all_cookies.forEach(cookie => {
        count++;
        const [name, value] = cookie.split('=');
        cookies[name] = value;
    });

    return count > 0 ? cookies : null;
}

function request(url, head) {
    return fetch(url, head).then(async (response) => {
        /*let text = await response.text();
        console.log("hello", typeof text);
        let text2 = "";
        for (let i = 0; i < text.length; i++)
            text2 += text.charAt(i);

        // console.log(text);
        return JSON.parse(text);*/
        return response.json();
    }).catch(error => {
        console.error(error);
    });
}

function get_buyer_token() {
    const cookies = get_cookies();
    if (cookies === null || cookies.Token === undefined)
        return undefined;

    return cookies.Token;
}

document.addEventListener("DOMContentLoaded", () => {
    const cookies = get_cookies();
    if (cookies === null || cookies.UserId === undefined || cookies.SessionToken === undefined)
        return;

    console.log("Validating user data...");
    const request_data = structuredClone(REQUEST_BASE);
    request_data.headers["User-Id"] = cookies.UserId;
    request_data.headers["Session-Token"] = cookies.SessionToken;

    request("validate_token", request_data).then(data => {
        if (data.error !== undefined) {
            console.error(data.error);
            return;
        }

        valid_session = true;
    }).catch(error => {
        console.error(error);
    });
});
