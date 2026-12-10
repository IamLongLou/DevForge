use tauri::Url;

pub(crate) fn open_https_url(url: &Url) -> Result<(), String> {
    validate_https_url(url)?;
    open_url(url)
}

pub(crate) fn open_web_url(url: &Url) -> Result<(), String> {
    validate_web_url(url)?;
    open_url(url)
}

fn validate_https_url(url: &Url) -> Result<(), String> {
    if url.scheme() == "https" {
        Ok(())
    } else {
        Err("only https URLs may be opened".to_string())
    }
}

fn validate_web_url(url: &Url) -> Result<(), String> {
    if matches!(url.scheme(), "http" | "https") {
        Ok(())
    } else {
        Err("only http(s) URLs may be opened".to_string())
    }
}

fn open_url(url: &Url) -> Result<(), String> {
    open::that_detached(url.as_str()).map_err(|error| error.to_string())
}

#[cfg(test)]
mod tests {
    use super::{validate_https_url, validate_web_url};
    use tauri::Url;

    #[test]
    fn https_only_opening_rejects_non_https_schemes() {
        let https = Url::parse("https://example.test/path").expect("valid URL");
        let http = Url::parse("http://example.test/path").expect("valid URL");
        let file = Url::parse("file:///tmp/example").expect("valid URL");

        assert!(validate_https_url(&https).is_ok());
        assert_eq!(
            validate_https_url(&http).unwrap_err(),
            "only https URLs may be opened"
        );
        assert_eq!(
            validate_https_url(&file).unwrap_err(),
            "only https URLs may be opened"
        );
    }

    #[test]
    fn web_opening_rejects_non_http_schemes() {
        let https = Url::parse("https://example.test/path").expect("valid URL");
        let http = Url::parse("http://example.test/path").expect("valid URL");
        let javascript = Url::parse("javascript:alert(1)").expect("valid URL");

        assert!(validate_web_url(&https).is_ok());
        assert!(validate_web_url(&http).is_ok());
        assert_eq!(
            validate_web_url(&javascript).unwrap_err(),
            "only http(s) URLs may be opened"
        );
    }
}
