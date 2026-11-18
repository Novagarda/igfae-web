<?php
/**
 * Staff profile URLs: canonical /persoal/{slug}/{id}/; legacy /persoa/ → 301 or 404.
 */

function igfae_personnel_profile_page_id(): int {
	static $cached = null;
	if ( $cached !== null ) {
		return $cached;
	}
	$cached = 0;
	if ( function_exists( 'get_field' ) ) {
		$page_id = get_field( 'paxina_de_persoa', 'option' );
		if ( $page_id ) {
			$cached = (int) $page_id;
		}
	}
	if ( ! $cached ) {
		$cached = 16091;
	}
	return $cached;
}

function igfae_personnel_listing_page_id(): int {
	static $cached = null;
	if ( $cached !== null ) {
		return $cached;
	}
	$cached = 0;
	if ( function_exists( 'get_field' ) ) {
		$page_id = get_field( 'pagina_de_personal', 'option' );
		if ( $page_id ) {
			$cached = (int) $page_id;
		}
	}
	if ( ! $cached ) {
		$cached = 16085;
	}
	return $cached;
}

function igfae_personnel_slug_from_name( string $full_name ): string {
	return sanitize_title_for_query( sanitize_file_name( $full_name ) );
}

/**
 * @param IgfaePersonal|int $person_or_id
 */
function igfae_personnel_profile_url( $person_or_id, ?string $full_name = null ): string {
	if ( $person_or_id instanceof IgfaePersonal ) {
		$id        = $person_or_id->getId();
		$full_name = $person_or_id->getFullName();
	} else {
		$id = (int) $person_or_id;
	}

	$base = get_permalink( igfae_personnel_listing_page_id() );
	if ( ! $base ) {
		return home_url( '/' );
	}

	return trailingslashit( $base ) . igfae_personnel_slug_from_name( (string) $full_name ) . '/' . $id . '/';
}

function igfae_request_path(): string {
	$uri  = isset( $_SERVER['REQUEST_URI'] ) ? (string) $_SERVER['REQUEST_URI'] : '';
	$path = wp_parse_url( $uri, PHP_URL_PATH );
	return is_string( $path ) ? $path : '';
}

function igfae_request_is_persoa_index_path(): bool {
	return (bool) preg_match( '#/persoa/?$#', igfae_request_path() );
}

function igfae_request_is_legacy_persoa_profile_path(): bool {
	return (bool) preg_match( '#/persoa/.+#', igfae_request_path() );
}

function igfae_parse_personnel_id_from_path_param( $param ): ?int {
	if ( ! is_string( $param ) || $param === '' ) {
		return null;
	}
	$tail = substr( $param, strrpos( $param, '/' ) + 1 );
	if ( $tail === '' || ! ctype_digit( $tail ) ) {
		return null;
	}
	return (int) $tail;
}

function igfae_register_personnel_rewrites(): void {
	$profile_page = igfae_personnel_profile_page_id();
	add_rewrite_rule(
		'^persoal/([^/]+)/([0-9]+)/?$',
		'index.php?page_id=' . $profile_page . '&id=$matches[1]/$matches[2]',
		'top'
	);
	add_rewrite_rule(
		'^persoa/(.*)/?',
		'index.php?page_id=' . $profile_page . '&id=$matches[1]',
		'top'
	);
}

function igfae_query_is_personnel_profile( ?array $query = null ): bool {
	if ( ! is_array( $query ) ) {
		global $wp_query;
		$query = isset( $wp_query->query ) && is_array( $wp_query->query ) ? $wp_query->query : [];
	}
	$profile_page = igfae_personnel_profile_page_id();
	if ( empty( $query['page_id'] ) || (int) $query['page_id'] !== $profile_page ) {
		return false;
	}
	$id = get_query_var( 'id' );
	return is_string( $id ) && $id !== '';
}

add_action( 'init', 'igfae_register_personnel_rewrites' );

add_filter( 'redirect_canonical', 'igfae_disable_canonical_for_personnel_profiles', 10, 2 );
function igfae_disable_canonical_for_personnel_profiles( $redirect_url, $requested_url ) {
	if ( igfae_query_is_personnel_profile() ) {
		return false;
	}
	return $redirect_url;
}

add_filter( 'pre_handle_404', 'igfae_pre_handle_404_personnel_profiles', 10, 2 );
function igfae_pre_handle_404_personnel_profiles( $preempt, $wp_query ) {
	$query = isset( $wp_query->query ) && is_array( $wp_query->query ) ? $wp_query->query : [];
	if ( ! empty( $query['page_id'] ) && (int) $query['page_id'] === igfae_personnel_profile_page_id() ) {
		$id = get_query_var( 'id' );
		if ( is_string( $id ) && $id !== '' ) {
			$wp_query->is_404 = false;
			return true;
		}
	}
	return $preempt;
}

add_filter( 'wpseo_exclude_from_sitemap_by_post_ids', 'igfae_exclude_legacy_persoa_page_from_sitemap' );
function igfae_exclude_legacy_persoa_page_from_sitemap( $excluded ) {
	if ( ! is_array( $excluded ) ) {
		$excluded = [];
	}
	$excluded[] = igfae_personnel_profile_page_id();
	return $excluded;
}

add_action( 'template_redirect', 'igfae_template_redirect_persoa_routes', 5 );
function igfae_template_redirect_persoa_routes(): void {
	if ( igfae_request_is_persoa_index_path() ) {
		$listing_id = igfae_personnel_listing_page_id();
		if ( $listing_id ) {
			wp_safe_redirect( get_permalink( $listing_id ), 301 );
			exit;
		}
		igfae_render_404( true );
	}

	if ( ! igfae_request_is_legacy_persoa_profile_path() ) {
		return;
	}

	$param = get_query_var( 'id' );
	$pid   = igfae_parse_personnel_id_from_path_param( $param );
	if ( ! $pid ) {
		igfae_render_404( true );
	}

	$personnel = IgfaePersonal::fetch( '', null, null, $pid );
	if ( empty( $personnel ) || ! isset( $personnel[0] ) ) {
		igfae_render_404( true );
	}

	wp_safe_redirect( igfae_personnel_profile_url( $personnel[0] ), 301 );
	exit;
}